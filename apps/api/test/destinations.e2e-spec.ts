import {
  catalogOptionsResponseSchema,
  regionListResponseSchema,
  regionSchema,
  specialEventSchema,
} from '@atlas/shared';
import { CreateRegionUseCase } from '../src/modules/destinations/application/create-region.use-case.js';
import { CreateSpecialEventUseCase } from '../src/modules/destinations/application/create-special-event.use-case.js';
import { DeleteRegionUseCase } from '../src/modules/destinations/application/delete-region.use-case.js';
import { DeleteSpecialEventUseCase } from '../src/modules/destinations/application/delete-special-event.use-case.js';
import { DestinationUsageRegistry } from '../src/modules/destinations/application/destination-usage.registry.js';
import { GetRegionUseCase } from '../src/modules/destinations/application/get-region.use-case.js';
import { GetSpecialEventUseCase } from '../src/modules/destinations/application/get-special-event.use-case.js';
import { ListRegionOptionsUseCase } from '../src/modules/destinations/application/list-region-options.use-case.js';
import { ListRegionsUseCase } from '../src/modules/destinations/application/list-regions.use-case.js';
import { ListSpecialEventOptionsUseCase } from '../src/modules/destinations/application/list-special-event-options.use-case.js';
import { ListSpecialEventsUseCase } from '../src/modules/destinations/application/list-special-events.use-case.js';
import { ReorderRegionsUseCase } from '../src/modules/destinations/application/reorder-regions.use-case.js';
import { SetRegionActiveUseCase } from '../src/modules/destinations/application/set-region-active.use-case.js';
import { SetSpecialEventActiveUseCase } from '../src/modules/destinations/application/set-special-event-active.use-case.js';
import { UpdateRegionUseCase } from '../src/modules/destinations/application/update-region.use-case.js';
import { UpdateSpecialEventUseCase } from '../src/modules/destinations/application/update-special-event.use-case.js';
import type { DestinationEntity } from '../src/modules/destinations/domain/destination-usage.js';
import { REGION_REPOSITORY } from '../src/modules/destinations/domain/region.js';
import { SPECIAL_EVENT_REPOSITORY } from '../src/modules/destinations/domain/special-event.js';
import { AdminRegionsController } from '../src/modules/destinations/interface/admin-regions.controller.js';
import { AdminSpecialEventsController } from '../src/modules/destinations/interface/admin-special-events.controller.js';
import { FakeUsages, InMemoryRegions, InMemorySpecialEvents } from './fakes/destination-fakes.js';
import { createAdminTestApp, type AdminTestApp } from './support/admin-test-app.js';

/** HU-CRU-09 por HTTP, con repositorios en memoria. */
describe('Regiones y eventos especiales (e2e)', () => {
  let t: AdminTestApp;
  const regions = new InMemoryRegions();
  const events = new InMemorySpecialEvents();
  const usages = new FakeUsages<DestinationEntity>();

  beforeAll(async () => {
    const registry = new DestinationUsageRegistry();
    registry.register(usages);
    t = await createAdminTestApp({
      controllers: [AdminRegionsController, AdminSpecialEventsController],
      providers: [
        ListRegionsUseCase,
        ListRegionOptionsUseCase,
        GetRegionUseCase,
        CreateRegionUseCase,
        UpdateRegionUseCase,
        SetRegionActiveUseCase,
        DeleteRegionUseCase,
        ReorderRegionsUseCase,
        ListSpecialEventsUseCase,
        ListSpecialEventOptionsUseCase,
        GetSpecialEventUseCase,
        CreateSpecialEventUseCase,
        UpdateSpecialEventUseCase,
        SetSpecialEventActiveUseCase,
        DeleteSpecialEventUseCase,
        { provide: DestinationUsageRegistry, useValue: registry },
        { provide: REGION_REPOSITORY, useValue: regions },
        { provide: SPECIAL_EVENT_REPOSITORY, useValue: events },
      ],
    });
  });

  afterAll(() => t.app.close());

  const REGIONS = '/api/v1/admin/regions';
  const EVENTS = '/api/v1/admin/special-events';

  it('exige sesión (401) y catalogs.manage (403); el selector también con packages.edit', async () => {
    await t.http().get(REGIONS).expect(401);
    await t.http('AGENTE').get(REGIONS).expect(403);
    await t.http('AGENTE').post(REGIONS).send({ name: 'Caribe' }).expect(403);
    await t.http('AGENTE').get(`${REGIONS}/options`).expect(200);
    await t.http('AGENTE').get(`${EVENTS}/options`).expect(200);
    await t.http().get(`${REGIONS}/options`).expect(401);
  });

  it('crea, rechaza duplicados (409) y valida la entrada (400)', async () => {
    const res = await t.http('ADMIN').post(REGIONS).send({ name: 'Caribe' }).expect(201);
    expect(regionSchema.parse(res.body)).toMatchObject({ slug: 'caribe', isActive: true });

    const dup = await t.http('ADMIN').post(REGIONS).send({ name: 'caribe' }).expect(409);
    expect(dup.body.message).toBe('Ya existe una región con ese nombre.');

    const empty = await t.http('ADMIN').post(REGIONS).send({ name: '   ' }).expect(400);
    expect(empty.body.message).toContain('Escribe el nombre de la región.');
    await t.http('ADMIN').post(REGIONS).send({ name: 'Otra', color: 'rojo' }).expect(400);
    expect(t.audit.actions()).toContain('region.create');
  });

  it('lista con búsqueda y filtro de estado, y oculta las inactivas del selector', async () => {
    const created = await t.http('ADMIN').post(REGIONS).send({ name: 'Mediterráneo' }).expect(201);
    await t
      .http('ADMIN')
      .patch(`${REGIONS}/${created.body.id}/active`)
      .send({ isActive: false })
      .expect(200);

    const search = await t.http('ADMIN').get(`${REGIONS}?search=mediterraneo`).expect(200);
    expect(regionListResponseSchema.parse(search.body).data.map((r) => r.name)).toEqual([
      'Mediterráneo',
    ]);
    const active = await t.http('ADMIN').get(`${REGIONS}?status=active`).expect(200);
    expect(active.body.meta.totalItems).toBe(1);
    await t.http('ADMIN').get(`${REGIONS}?status=borrador`).expect(400);

    const options = await t.http('ADMIN').get(`${REGIONS}/options`).expect(200);
    expect(catalogOptionsResponseSchema.parse(options.body).data.map((o) => o.name)).toEqual([
      'Caribe',
    ]);
  });

  it('borrar en uso responde 409 y ofrece desactivar (criterio 1)', async () => {
    const caribe = [...regions.rows.values()].find((r) => r.name === 'Caribe')!;
    usages.set('region', caribe.id, 2);
    const res = await t.http('ADMIN').delete(`${REGIONS}/${caribe.id}`).expect(409);
    expect(res.body.message).toBe('Está en uso en 2 paquetes; puedes desactivarla.');
    await t.http('ADMIN').delete(`${REGIONS}/no-existe`).expect(404);
  });

  it('reordena con todas las regiones', async () => {
    const ids = [...regions.rows.keys()].reverse();
    await t.http('ADMIN').put(`${REGIONS}/order`).send({ ids }).expect(204);
    await t
      .http('ADMIN')
      .put(`${REGIONS}/order`)
      .send({ ids: [ids[0]] })
      .expect(400);
  });

  it('eventos: vigencia, fechas inválidas y selector sin vencidos (criterio 2)', async () => {
    const res = await t
      .http('ADMIN')
      .post(EVENTS)
      .send({ name: 'Cyber Day', startsOn: '2027-06-02', endsOn: '2027-06-04' })
      .expect(201);
    expect(specialEventSchema.parse(res.body)).toMatchObject({
      slug: 'cyber-day',
      startsOn: '2027-06-02',
      endsOn: '2027-06-04',
      isExpired: false,
    });
    await t
      .http('ADMIN')
      .post(EVENTS)
      .send({ name: 'Viejo', startsOn: '2020-01-01', endsOn: '2020-01-02' })
      .expect(201);

    const bad = await t
      .http('ADMIN')
      .post(EVENTS)
      .send({ name: 'Malo', startsOn: '2027-02-30', endsOn: null })
      .expect(400);
    expect(bad.body.message).toContain('La fecha de inicio no es válida.');
    await t
      .http('ADMIN')
      .post(EVENTS)
      .send({ name: 'Al revés', startsOn: '2027-06-04', endsOn: '2027-06-01' })
      .expect(400);

    const options = await t.http('AGENTE').get(`${EVENTS}/options`).expect(200);
    expect(options.body.data.map((o: { name: string }) => o.name)).toEqual(['Cyber Day']);
    const list = await t.http('ADMIN').get(EVENTS).expect(200);
    expect(list.body.data.find((e: { name: string }) => e.name === 'Viejo').isExpired).toBe(true);
  });
});
