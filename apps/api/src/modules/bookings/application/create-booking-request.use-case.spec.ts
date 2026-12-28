import { UnprocessableEntityException } from '@nestjs/common';
import { FakeAudit } from '../../../../test/fakes/auth-fakes.js';
import {
  FakeBookingLookup,
  InMemoryBookingRequests,
  MERAVIGLIA,
} from '../../../../test/fakes/booking-fakes.js';
import type { AuditService } from '../../audit/application/audit.service.js';
import type { PackageBookingLookupService } from '../../packages/application/package-booking-lookup.service.js';
import {
  CreateBookingRequestUseCase,
  type CreateBookingRequestInput,
} from './create-booking-request.use-case.js';

const NOW = new Date('2026-12-17T15:00:00Z');

const input = (overrides: Partial<CreateBookingRequestInput> = {}): CreateBookingRequestInput => ({
  packageSlug: MERAVIGLIA.packageSlug,
  departureId: 'dep-1',
  cabinCategoryId: 'cab-interior',
  adults: 2,
  minors: 0,
  documents: 'US_VISA',
  travelerType: 'NEW',
  fullName: '  Juan Rojas ',
  email: 'Juan.Rojas@Example.com ',
  phone: '+56 9 1234 5678',
  ip: '10.0.0.1',
  userAgent: 'jest',
  ...overrides,
});

describe('CreateBookingRequestUseCase (D-93)', () => {
  let requests: InMemoryBookingRequests;
  let audit: FakeAudit;
  let lookup: FakeBookingLookup;
  let useCase: CreateBookingRequestUseCase;

  beforeEach(() => {
    requests = new InMemoryBookingRequests();
    audit = new FakeAudit();
    lookup = new FakeBookingLookup();
    useCase = new CreateBookingRequestUseCase(
      requests,
      lookup as unknown as PackageBookingLookupService,
      audit as unknown as AuditService,
    );
  });

  it('guarda la solicitud con la copia del crucero y la audita sin datos de la persona', async () => {
    const { id } = await useCase.execute(input(), NOW);
    const saved = requests.rows[0]!;
    expect(saved).toMatchObject({
      id,
      status: 'NEW',
      packageId: 'pkg-meraviglia',
      packageTitle: 'MSC Meraviglia – Caribe y Bahamas',
      departureDate: '2027-01-10',
      departurePort: 'Miami, Estados Unidos',
      nights: 7,
      cabinName: 'Interior',
      fullName: 'Juan Rojas',
      email: 'juan.rojas@example.com',
      consentAt: NOW,
    });
    const entry = audit.entries.find((item) => item.action === 'booking-request.create');
    expect(entry?.entityId).toBe(id);
    expect(JSON.stringify(entry?.after)).not.toContain('Rojas');
  });

  it('rechaza una salida que ya no está a la venta', async () => {
    await expect(useCase.execute(input({ departureId: 'dep-x' }), NOW)).rejects.toThrow(
      UnprocessableEntityException,
    );
    expect(requests.rows).toHaveLength(0);
  });

  it('exige una cabina con tarifa en la salida', async () => {
    await expect(useCase.execute(input({ cabinCategoryId: null }), NOW)).rejects.toThrow(
      'Elige una cabina.',
    );
    await expect(useCase.execute(input({ cabinCategoryId: 'cab-suite' }), NOW)).rejects.toThrow(
      'no está disponible',
    );
  });

  it('si la salida no tiene cabinas con tarifa, la cabina queda por confirmar', async () => {
    lookup.departures[0] = { ...MERAVIGLIA, cabins: [] };
    await useCase.execute(input({ cabinCategoryId: null }), NOW);
    expect(requests.rows[0]?.cabinName).toBeNull();
  });

  it('no acepta más de 4 pasajeros por cabina', async () => {
    await expect(useCase.execute(input({ adults: 2, minors: 3 }), NOW)).rejects.toThrow(
      'máximo 4 pasajeros',
    );
  });

  it('la trampa para bots responde bien pero no guarda nada', async () => {
    await useCase.execute(input({ website: 'http://spam' }), NOW);
    expect(requests.rows).toHaveLength(0);
    expect(audit.entries).toHaveLength(0);
  });
});
