import {
  cancellationPolicyListResponseSchema,
  cancellationPolicySchema,
  cruiseLineListResponseSchema,
  cruiseLineSchema,
} from '@atlas/shared';
import { CatalogUsageRegistry } from '../src/modules/catalogs/application/catalog-usage.registry.js';
import { CreateCancellationPolicyUseCase } from '../src/modules/catalogs/application/create-cancellation-policy.use-case.js';
import { CreateCruiseLineUseCase } from '../src/modules/catalogs/application/create-cruise-line.use-case.js';
import { DeleteCancellationPolicyUseCase } from '../src/modules/catalogs/application/delete-cancellation-policy.use-case.js';
import { DeleteCruiseLineUseCase } from '../src/modules/catalogs/application/delete-cruise-line.use-case.js';
import { GetCruiseLineUseCase } from '../src/modules/catalogs/application/get-cruise-line.use-case.js';
import { ListCancellationPoliciesUseCase } from '../src/modules/catalogs/application/list-cancellation-policies.use-case.js';
import { ListCruiseLineOptionsUseCase } from '../src/modules/catalogs/application/list-cruise-line-options.use-case.js';
import { ListCruiseLinesUseCase } from '../src/modules/catalogs/application/list-cruise-lines.use-case.js';
import { SetCruiseLineActiveUseCase } from '../src/modules/catalogs/application/set-cruise-line-active.use-case.js';
import { UpdateCancellationPolicyUseCase } from '../src/modules/catalogs/application/update-cancellation-policy.use-case.js';
import { UpdateCruiseLineUseCase } from '../src/modules/catalogs/application/update-cruise-line.use-case.js';
import { CANCELLATION_POLICY_REPOSITORY } from '../src/modules/catalogs/domain/cancellation-policy.js';
import type { CatalogEntity } from '../src/modules/catalogs/domain/catalog-usage.js';
import { CRUISE_LINE_REPOSITORY } from '../src/modules/catalogs/domain/cruise-line.js';
import { AdminCancellationPoliciesController } from '../src/modules/catalogs/interface/admin-cancellation-policies.controller.js';
import { AdminCruiseLinesController } from '../src/modules/catalogs/interface/admin-cruise-lines.controller.js';
import { MediaLookupService } from '../src/modules/media/application/media-lookup.service.js';
import { MEDIA_REPOSITORY } from '../src/modules/media/domain/media-file.js';
import {
  addMedia,
  InMemoryCancellationPolicies,
  InMemoryCruiseLines,
  MSC_TIERS,
} from './fakes/catalog-fakes.js';
import { FakeUsages } from './fakes/destination-fakes.js';
import { InMemoryMedia } from './fakes/media-fakes.js';
import { createAdminTestApp, type AdminTestApp } from './support/admin-test-app.js';

/** HU-CRU-01 por HTTP, con repositorios en memoria. */
describe('Navieras (e2e)', () => {
  let t: AdminTestApp;
  let logoId = '';
  const lines = new InMemoryCruiseLines();
  const policies = new InMemoryCancellationPolicies();
  const media = new InMemoryMedia();
  const usages = new FakeUsages<CatalogEntity>();
  const LINES = '/api/v1/admin/cruise-lines';

  beforeAll(async () => {
    const registry = new CatalogUsageRegistry();
    registry.register(usages);
    logoId = (await addMedia(media)).id;
    t = await createAdminTestApp({
      controllers: [AdminCruiseLinesController, AdminCancellationPoliciesController],
      providers: [
        MediaLookupService,
        ListCruiseLinesUseCase,
        ListCruiseLineOptionsUseCase,
        GetCruiseLineUseCase,
        CreateCruiseLineUseCase,
        UpdateCruiseLineUseCase,
        SetCruiseLineActiveUseCase,
        DeleteCruiseLineUseCase,
        ListCancellationPoliciesUseCase,
        CreateCancellationPolicyUseCase,
        UpdateCancellationPolicyUseCase,
        DeleteCancellationPolicyUseCase,
        { provide: CatalogUsageRegistry, useValue: registry },
        { provide: MEDIA_REPOSITORY, useValue: media },
        { provide: CRUISE_LINE_REPOSITORY, useValue: lines },
        { provide: CANCELLATION_POLICY_REPOSITORY, useValue: policies },
      ],
    });
  });

  afterAll(() => t.app.close());

  const virgin = () => ({
    name: 'Virgin Voyages',
    logoMediaId: logoId,
    tipsPrepaidPerNightUsd: '20',
    tipsOnboardPerNightUsd: '22.5',
    tipsNotes: 'Se cobran por noche y por pasajero.',
  });

  it('exige sesión (401) y catalogs.manage (403); el selector acepta packages.edit', async () => {
    await t.http().get(LINES).expect(401);
    await t.http('AGENTE').get(LINES).expect(403);
    await t.http('AGENTE').post(LINES).send(virgin()).expect(403);
    await t.http('AGENTE').get(`${LINES}/options`).expect(200);
  });

  it('crea con logo (criterio 1) y rechaza el nombre repetido (criterio 2)', async () => {
    const res = await t.http('ADMIN').post(LINES).send(virgin()).expect(201);
    expect(cruiseLineSchema.parse(res.body)).toMatchObject({
      name: 'Virgin Voyages',
      tipsPrepaidPerNightUsd: '20',
      logo: { id: logoId },
    });
    const dup = await t.http('ADMIN').post(LINES).send(virgin()).expect(409);
    expect(dup.body.message).toBe('Ya existe una naviera con ese nombre.');
    expect(t.audit.actions()).toContain('cruise_line.create');
  });

  it.each([
    [{ tipsPrepaidPerNightUsd: '-1' }, 'Propina prepago por noche: escribe un monto en USD'],
    [{ tipsOnboardPerNightUsd: '1.234' }, 'Propina a bordo por noche: escribe un monto en USD'],
    [{ name: '' }, 'Escribe el nombre de la naviera.'],
    [{ logoMediaId: '' }, 'Elige el logo de la naviera.'],
    [{ tipsNotes: 'x'.repeat(501) }, 'La nota de propinas admite hasta 500 caracteres.'],
  ])('valida la entrada (400): %p', async (patch, message) => {
    const res = await t
      .http('ADMIN')
      .post(LINES)
      .send({ ...virgin(), name: 'Otra', ...patch })
      .expect(400);
    expect(res.body.message.join(' ')).toContain(message);
  });

  it('logo inexistente → 422', async () => {
    const res = await t
      .http('ADMIN')
      .post(LINES)
      .send({ ...virgin(), name: 'Sin logo', logoMediaId: 'no-existe' })
      .expect(422);
    expect(res.body.message).toBe('El logo elegido ya no existe en la biblioteca. Elige otro.');
  });

  it('con barcos solo se desactiva (criterio 3) y sale del selector (criterio 4)', async () => {
    const list = await t.http('ADMIN').get(`${LINES}?search=virgin`).expect(200);
    const line = cruiseLineListResponseSchema.parse(list.body).data[0]!;
    lines.ships.set(line.id, 1);
    const res = await t.http('ADMIN').delete(`${LINES}/${line.id}`).expect(409);
    expect(res.body.message).toBe('Tiene 1 barco; puedes desactivarla.');
    await t.http('ADMIN').patch(`${LINES}/${line.id}/active`).send({ isActive: false }).expect(200);
    const options = await t.http('ADMIN').get(`${LINES}/options`).expect(200);
    expect(options.body.data).toEqual([]);
  });

  describe('políticas de cancelación', () => {
    let lineId = '';
    const path = () => `${LINES}/${lineId}/cancellation-policies`;
    const body = (overrides = {}) => ({
      name: 'Menos de 15 noches',
      minNights: null,
      maxNights: 14,
      tiers: MSC_TIERS,
      ...overrides,
    });

    beforeAll(() => {
      lineId = [...lines.rows.keys()][0]!;
    });

    it('crea y lista las políticas con sus tramos', async () => {
      const res = await t.http('ADMIN').post(path()).send(body()).expect(201);
      expect(cancellationPolicySchema.parse(res.body).tiers).toHaveLength(6);
      const list = await t.http('ADMIN').get(path()).expect(200);
      expect(cancellationPolicyListResponseSchema.parse(list.body).data).toHaveLength(1);
      expect(t.audit.actions()).toContain('cancellation_policy.create');
    });

    it('tramos con solape → 422 con el detalle', async () => {
      const res = await t
        .http('ADMIN')
        .post(path())
        .send(
          body({
            name: 'Larga',
            minNights: 15,
            maxNights: null,
            tiers: [
              {
                daysBeforeMin: 0,
                daysBeforeMax: 30,
                penaltyType: 'PERCENT_OF_TOTAL',
                penaltyValue: '100',
              },
              {
                daysBeforeMin: 20,
                daysBeforeMax: null,
                penaltyType: 'PERCENT_OF_TOTAL',
                penaltyValue: '50',
              },
            ],
          }),
        )
        .expect(422);
      expect(res.body.message).toEqual(['Los tramos 0 a 30 días y 20 días o más se solapan.']);
    });

    it('valida los tramos en el DTO (400) y el porcentaje máximo (422)', async () => {
      await t
        .http('ADMIN')
        .post(path())
        .send(
          body({
            tiers: [
              { daysBeforeMin: -1, daysBeforeMax: null, penaltyType: 'X', penaltyValue: '1' },
            ],
          }),
        )
        .expect(400);
      const res = await t
        .http('ADMIN')
        .post(path())
        .send(
          body({
            name: 'Larga',
            minNights: 15,
            maxNights: null,
            tiers: [
              {
                daysBeforeMin: 0,
                daysBeforeMax: null,
                penaltyType: 'PERCENT_OF_TOTAL',
                penaltyValue: '150',
              },
            ],
          }),
        )
        .expect(422);
      expect(res.body.message).toEqual(['En el tramo 1, el porcentaje no puede superar 100.']);
    });

    it('de otra naviera o inexistente → 404', async () => {
      await t.http('ADMIN').get(`${LINES}/no-existe/cancellation-policies`).expect(404);
      const policyId = [...policies.rows.keys()][0]!;
      await t.http('ADMIN').delete(`${LINES}/otra/cancellation-policies/${policyId}`).expect(404);
    });
  });
});
