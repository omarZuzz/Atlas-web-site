import {
  cruiseLineInclusionsResponseSchema,
  inclusionItemListResponseSchema,
  inclusionItemSchema,
  quickInclusionItemResponseSchema,
} from '@atlas/shared';
import { CatalogUsageRegistry } from '../src/modules/catalogs/application/catalog-usage.registry.js';
import { CreateInclusionItemUseCase } from '../src/modules/catalogs/application/create-inclusion-item.use-case.js';
import { DeleteInclusionItemUseCase } from '../src/modules/catalogs/application/delete-inclusion-item.use-case.js';
import { GetInclusionItemUseCase } from '../src/modules/catalogs/application/get-inclusion-item.use-case.js';
import { ListCruiseLineInclusionsUseCase } from '../src/modules/catalogs/application/list-cruise-line-inclusions.use-case.js';
import { ListInclusionItemOptionsUseCase } from '../src/modules/catalogs/application/list-inclusion-item-options.use-case.js';
import { ListInclusionItemsUseCase } from '../src/modules/catalogs/application/list-inclusion-items.use-case.js';
import { QuickCreateInclusionItemUseCase } from '../src/modules/catalogs/application/quick-create-inclusion-item.use-case.js';
import { SaveCruiseLineInclusionsUseCase } from '../src/modules/catalogs/application/save-cruise-line-inclusions.use-case.js';
import { SetInclusionItemActiveUseCase } from '../src/modules/catalogs/application/set-inclusion-item-active.use-case.js';
import { UpdateInclusionItemUseCase } from '../src/modules/catalogs/application/update-inclusion-item.use-case.js';
import type { CatalogEntity } from '../src/modules/catalogs/domain/catalog-usage.js';
import { CRUISE_LINE_REPOSITORY } from '../src/modules/catalogs/domain/cruise-line.js';
import {
  CRUISE_LINE_INCLUSION_REPOSITORY,
  INCLUSION_ITEM_REPOSITORY,
} from '../src/modules/catalogs/domain/inclusion-item.js';
import { AdminCruiseLineInclusionsController } from '../src/modules/catalogs/interface/admin-cruise-line-inclusions.controller.js';
import { AdminInclusionItemsController } from '../src/modules/catalogs/interface/admin-inclusion-items.controller.js';
import {
  InMemoryCruiseLineInclusions,
  InMemoryCruiseLines,
  InMemoryInclusionItems,
} from './fakes/catalog-fakes.js';
import { FakeUsages } from './fakes/destination-fakes.js';
import { createAdminTestApp, type AdminTestApp } from './support/admin-test-app.js';

/** HU-CRU-07 y los ítems habituales de la naviera (D-35) por HTTP. */
describe('Ítems Incluye / No incluye (e2e)', () => {
  let t: AdminTestApp;
  let lineId = '';
  const items = new InMemoryInclusionItems();
  const lines = new InMemoryCruiseLines();
  const inclusions = new InMemoryCruiseLineInclusions();
  const usages = new FakeUsages<CatalogEntity>();
  const ITEMS = '/api/v1/admin/inclusion-items';

  beforeAll(async () => {
    const registry = new CatalogUsageRegistry();
    registry.register(usages);
    lineId = (
      await lines.create({
        name: 'MSC Cruceros',
        logoMediaId: 'logo',
        tipsPrepaidPerNightUsd: null,
        tipsOnboardPerNightUsd: null,
        tipsNotes: null,
      })
    ).id;
    t = await createAdminTestApp({
      controllers: [AdminInclusionItemsController, AdminCruiseLineInclusionsController],
      providers: [
        ListInclusionItemsUseCase,
        ListInclusionItemOptionsUseCase,
        GetInclusionItemUseCase,
        CreateInclusionItemUseCase,
        QuickCreateInclusionItemUseCase,
        UpdateInclusionItemUseCase,
        SetInclusionItemActiveUseCase,
        DeleteInclusionItemUseCase,
        ListCruiseLineInclusionsUseCase,
        SaveCruiseLineInclusionsUseCase,
        { provide: CatalogUsageRegistry, useValue: registry },
        { provide: INCLUSION_ITEM_REPOSITORY, useValue: items },
        { provide: CRUISE_LINE_REPOSITORY, useValue: lines },
        { provide: CRUISE_LINE_INCLUSION_REPOSITORY, useValue: inclusions },
      ],
    });
  });

  afterAll(() => t.app.close());

  it('exige sesión (401); el catálogo exige catalogs.manage (403)', async () => {
    await t.http().get(ITEMS).expect(401);
    await t.http('AGENTE').get(ITEMS).expect(403);
    await t.http('AGENTE').post(ITEMS).send({ label: 'Wifi' }).expect(403);
  });

  it('crea con ícono y tipo; el texto repetido sin tildes ni mayúsculas → 409', async () => {
    const res = await t
      .http('ADMIN')
      .post(ITEMS)
      .send({ label: 'Pensión completa', icon: 'utensils', suggestedType: 'INCLUDED' })
      .expect(201);
    expect(inclusionItemSchema.parse(res.body)).toMatchObject({
      label: 'Pensión completa',
      icon: 'utensils',
      suggestedType: 'INCLUDED',
    });
    const dup = await t.http('ADMIN').post(ITEMS).send({ label: 'PENSION COMPLETA' }).expect(409);
    expect(dup.body.message).toBe(
      'Ya existe el ítem «Pensión completa». Úsalo en lugar de crear otro.',
    );
  });

  it.each([
    [{ label: '' }, 'Escribe el texto del ítem.'],
    [{ label: 'x'.repeat(151) }, 'El texto admite hasta 150 caracteres.'],
    [{ label: 'Wifi', icon: 'rocket' }, 'Elige un ícono de la lista.'],
    [{ label: 'Wifi', suggestedType: 'OTRO' }, 'Elige el tipo: Incluye, No incluye o Ambos.'],
  ])('valida la entrada (400): %p', async (body, message) => {
    const res = await t.http('ADMIN').post(ITEMS).send(body).expect(400);
    expect(res.body.message.join(' ')).toContain(message);
  });

  it('criterios 1 a 3: un agente crea desde el paquete; si existe, recibe el existente', async () => {
    const created = quickInclusionItemResponseSchema.parse(
      (
        await t
          .http('AGENTE')
          .post(`${ITEMS}/quick`)
          .send({ label: 'Tasas portuarias' })
          .expect(200)
      ).body,
    );
    expect(created).toMatchObject({ created: true, item: { label: 'Tasas portuarias' } });
    const again = quickInclusionItemResponseSchema.parse(
      (
        await t
          .http('AGENTE')
          .post(`${ITEMS}/quick`)
          .send({ label: 'tasas  PORTUARIAS' })
          .expect(200)
      ).body,
    );
    expect(again).toEqual({ created: false, item: created.item });
    await t
      .http('AGENTE')
      .patch(`${ITEMS}/${created.item.id}/active`)
      .send({ isActive: false })
      .expect(403);
    await t.http('AGENTE').put(`${ITEMS}/${created.item.id}`).send({ label: 'Otra' }).expect(403);
  });

  it('desactivar lo saca del selector; en uso no se elimina', async () => {
    const list = inclusionItemListResponseSchema.parse(
      (await t.http('ADMIN').get(`${ITEMS}?search=tasas`).expect(200)).body,
    );
    const id = list.data[0]!.id;
    await t.http('ADMIN').patch(`${ITEMS}/${id}/active`).send({ isActive: false }).expect(200);
    const options = (await t.http('AGENTE').get(`${ITEMS}/options`).expect(200)).body.data;
    expect(options.map((o: { label: string }) => o.label)).toEqual(['Pensión completa']);
    usages.set('inclusion_item', id, 2);
    const res = await t.http('ADMIN').delete(`${ITEMS}/${id}`).expect(409);
    expect(res.body.message).toBe('Está en uso en 2 paquetes; puedes desactivarlo.');
  });

  describe('ítems habituales de la naviera (D-35)', () => {
    const path = () => `/api/v1/admin/cruise-lines/${lineId}/inclusions`;

    it('guarda la lista en orden y el agente la puede leer (no editar)', async () => {
      const all = inclusionItemListResponseSchema.parse(
        (await t.http('ADMIN').get(ITEMS).expect(200)).body,
      ).data;
      const pension = all.find((i) => i.label === 'Pensión completa')!;
      const tasas = all.find((i) => i.label === 'Tasas portuarias')!;
      const body = {
        items: [
          { inclusionItemId: pension.id, kind: 'INCLUDED', detail: 'Restaurantes buffet' },
          { inclusionItemId: tasas.id, kind: 'EXCLUDED', detail: null },
        ],
      };
      // Tasas está inactivo: no se puede agregar.
      const inactive = await t.http('ADMIN').put(path()).send(body).expect(422);
      expect(inactive.body.message).toContain('Tasas portuarias');
      await t.http('ADMIN').patch(`${ITEMS}/${tasas.id}/active`).send({ isActive: true });
      const saved = cruiseLineInclusionsResponseSchema.parse(
        (await t.http('ADMIN').put(path()).send(body).expect(200)).body,
      );
      expect(saved.data.map((r) => [r.item.label, r.kind])).toEqual([
        ['Pensión completa', 'INCLUDED'],
        ['Tasas portuarias', 'EXCLUDED'],
      ]);
      await t.http('AGENTE').get(path()).expect(200);
      await t.http('AGENTE').put(path()).send(body).expect(403);
      expect(t.audit.actions()).toContain('cruise_line.inclusions.update');
    });

    it('rechaza ítems repetidos (400) y una naviera inexistente (404)', async () => {
      const id = [...items.rows.keys()][0]!;
      const twice = { items: [0, 1].map(() => ({ inclusionItemId: id, kind: 'INCLUDED' })) };
      await t.http('ADMIN').put(path()).send(twice).expect(400);
      await t.http('ADMIN').get('/api/v1/admin/cruise-lines/no-existe/inclusions').expect(404);
    });
  });
});
