import { bookingRequestListResponseSchema, PermissionKey, RoleName } from '@atlas/shared';
import { CreateBookingRequestUseCase } from '../src/modules/bookings/application/create-booking-request.use-case.js';
import { ListBookingRequestsUseCase } from '../src/modules/bookings/application/list-booking-requests.use-case.js';
import { UpdateBookingRequestStatusUseCase } from '../src/modules/bookings/application/update-booking-request-status.use-case.js';
import { BOOKING_REQUEST_REPOSITORY } from '../src/modules/bookings/domain/booking-request.js';
import { AdminBookingRequestsController } from '../src/modules/bookings/interface/admin-booking-requests.controller.js';
import { PublicBookingRequestsController } from '../src/modules/bookings/interface/public-booking-requests.controller.js';
import { PackageBookingLookupService } from '../src/modules/packages/application/package-booking-lookup.service.js';
import { ROLE_PERMISSION_REPOSITORY } from '../src/modules/roles/domain/role-permission.repository.js';
import { FakeBookingLookup, InMemoryBookingRequests, MERAVIGLIA } from './fakes/booking-fakes.js';
import { InMemoryRolePermissions } from './fakes/roles-fakes.js';
import { createAdminTestApp, type AdminTestApp } from './support/admin-test-app.js';

const PUBLIC = '/api/v1/booking-requests';
const ADMIN = '/api/v1/admin/booking-requests';

const form = (overrides: Record<string, unknown> = {}) => ({
  packageSlug: MERAVIGLIA.packageSlug,
  departureId: 'dep-1',
  cabinCategoryId: 'cab-interior',
  adults: 2,
  minors: 1,
  documents: 'US_VISA_AND_PASSPORT',
  travelerType: 'FREQUENT',
  fullName: 'Juan Rojas',
  email: 'juan@example.com',
  phone: '+56 9 1234 5678',
  consent: true,
  ...overrides,
});

/** D-93 · Pre-reserva desde la ficha y bandeja de solicitudes del panel. */
describe('Solicitudes de pre-reserva (e2e)', () => {
  let t: AdminTestApp;
  const requests = new InMemoryBookingRequests();
  const permissions = new InMemoryRolePermissions();

  beforeAll(async () => {
    t = await createAdminTestApp({
      controllers: [PublicBookingRequestsController, AdminBookingRequestsController],
      providers: [
        CreateBookingRequestUseCase,
        ListBookingRequestsUseCase,
        UpdateBookingRequestStatusUseCase,
        { provide: BOOKING_REQUEST_REPOSITORY, useValue: requests },
        { provide: PackageBookingLookupService, useValue: new FakeBookingLookup() },
        { provide: ROLE_PERMISSION_REPOSITORY, useValue: permissions },
      ],
    });
  });

  afterAll(() => t.app.close());

  describe('envío desde el sitio (sin sesión)', () => {
    it('guarda la solicitud y responde solo el id', async () => {
      const res = await t.http().post(PUBLIC).send(form()).expect(201);
      expect(Object.keys(res.body)).toEqual(['id']);
      expect(requests.rows.at(-1)).toMatchObject({
        cabinName: 'Interior',
        adults: 2,
        minors: 1,
        status: 'NEW',
      });
    });

    it('valida los campos (400) y la aceptación de la política', async () => {
      const bad = await t
        .http()
        .post(PUBLIC)
        .send(form({ consent: false, email: 'no-es-correo', adults: 0 }))
        .expect(400);
      const message = JSON.stringify(bad.body.message);
      expect(message).toContain('política de privacidad');
      expect(message).toContain('correo');
      await t
        .http()
        .post(PUBLIC)
        .send(form({ documents: 'OTRO' }))
        .expect(400);
      await t
        .http()
        .post(PUBLIC)
        .send({ ...form(), extra: 1 })
        .expect(400);
    });

    it('rechaza salidas que no están a la venta, cabinas sin tarifa y más de 4 pasajeros (422)', async () => {
      await t
        .http()
        .post(PUBLIC)
        .send(form({ departureId: 'dep-2' }))
        .expect(422);
      await t
        .http()
        .post(PUBLIC)
        .send(form({ cabinCategoryId: 'cab-suite' }))
        .expect(422);
      await t
        .http()
        .post(PUBLIC)
        .send(form({ adults: 3, minors: 2 }))
        .expect(422);
    });
  });

  describe('panel', () => {
    it('exige sesión (401) y el permiso bookings.view (403)', async () => {
      await t.http().get(ADMIN).expect(401);
      const agente = permissions.assignments.get(RoleName.AGENTE)!;
      agente.delete(PermissionKey.BOOKINGS_VIEW);
      await t.http('AGENTE').get(ADMIN).expect(403);
      agente.add(PermissionKey.BOOKINGS_VIEW);
      await t.http('AGENTE').get(ADMIN).expect(200);
    });

    it('lista las más recientes primero, filtra por estado y busca por nombre o correo', async () => {
      await t
        .http()
        .post(PUBLIC)
        .send(form({ fullName: 'Ana Pérez', email: 'ana@example.com' }))
        .expect(201);
      const all = bookingRequestListResponseSchema.parse(
        (await t.http('AGENTE').get(ADMIN).expect(200)).body,
      );
      expect(all.data.map((item) => item.fullName)).toEqual(['Ana Pérez', 'Juan Rojas']);
      expect(all.counts).toMatchObject({ ALL: 2, NEW: 2, CONTACTED: 0 });
      expect(all.data[0]).toMatchObject({
        packageTitle: 'MSC Meraviglia – Caribe y Bahamas',
        departureDate: '2027-01-10',
        cabinName: 'Interior',
      });
      const found = (await t.http('AGENTE').get(`${ADMIN}?search=ANA@`).expect(200)).body;
      expect(found.data).toHaveLength(1);
      await t.http('AGENTE').get(`${ADMIN}?status=OTRO`).expect(400);
    });

    it('cambia el estado con bookings.manage y lo audita', async () => {
      const id = requests.rows[0]!.id;
      const agente = permissions.assignments.get(RoleName.AGENTE)!;
      agente.delete(PermissionKey.BOOKINGS_MANAGE);
      await t
        .http('AGENTE')
        .patch(`${ADMIN}/${id}/status`)
        .send({ status: 'CONTACTED' })
        .expect(403);
      agente.add(PermissionKey.BOOKINGS_MANAGE);
      const res = await t
        .http('AGENTE')
        .patch(`${ADMIN}/${id}/status`)
        .send({ status: 'CONTACTED' })
        .expect(200);
      expect(res.body.status).toBe('CONTACTED');
      expect(
        t.audit.entries.filter((entry) => entry.action === 'booking-request.status'),
      ).toHaveLength(1);
      const contacted = (await t.http('AGENTE').get(`${ADMIN}?status=CONTACTED`).expect(200)).body;
      expect(contacted.data.map((item: { id: string }) => item.id)).toEqual([id]);
      await t
        .http('AGENTE')
        .patch(`${ADMIN}/no-existe/status`)
        .send({ status: 'CLOSED' })
        .expect(404);
      await t.http('AGENTE').patch(`${ADMIN}/${id}/status`).send({ status: 'PERDIDO' }).expect(400);
    });
  });
});
