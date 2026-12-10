import { cabinCategoryListResponseSchema, cabinCategorySchema } from '@atlas/shared';
import { CatalogUsageRegistry } from '../src/modules/catalogs/application/catalog-usage.registry.js';
import { CreateCabinCategoryUseCase } from '../src/modules/catalogs/application/create-cabin-category.use-case.js';
import { DeleteCabinCategoryUseCase } from '../src/modules/catalogs/application/delete-cabin-category.use-case.js';
import { ListCabinCategoriesUseCase } from '../src/modules/catalogs/application/list-cabin-categories.use-case.js';
import { ReorderCabinCategoriesUseCase } from '../src/modules/catalogs/application/reorder-cabin-categories.use-case.js';
import { SetCabinCategoryActiveUseCase } from '../src/modules/catalogs/application/set-cabin-category-active.use-case.js';
import { UpdateCabinCategoryUseCase } from '../src/modules/catalogs/application/update-cabin-category.use-case.js';
import { CABIN_CATEGORY_REPOSITORY } from '../src/modules/catalogs/domain/cabin-category.js';
import type { CatalogEntity } from '../src/modules/catalogs/domain/catalog-usage.js';
import { SHIP_REPOSITORY } from '../src/modules/catalogs/domain/ship.js';
import { AdminCabinCategoriesController } from '../src/modules/catalogs/interface/admin-cabin-categories.controller.js';
import { MediaLookupService } from '../src/modules/media/application/media-lookup.service.js';
import { MEDIA_REPOSITORY } from '../src/modules/media/domain/media-file.js';
import {
  addMedia,
  addPhoto,
  InMemoryCabinCategories,
  InMemoryCruiseLines,
  InMemoryShips,
  meravigliaInput,
} from './fakes/catalog-fakes.js';
import { FakeUsages } from './fakes/destination-fakes.js';
import { InMemoryMedia } from './fakes/media-fakes.js';
import { createAdminTestApp, type AdminTestApp } from './support/admin-test-app.js';

/** HU-CRU-03 por HTTP, con repositorios en memoria. */
describe('Categorías de cabina (e2e)', () => {
  let t: AdminTestApp;
  let path = '';
  let photoId = '';
  const lines = new InMemoryCruiseLines();
  const cabins = new InMemoryCabinCategories();
  const ships = new InMemoryShips(lines, cabins);
  const media = new InMemoryMedia();
  const usages = new FakeUsages<CatalogEntity>();

  beforeAll(async () => {
    const registry = new CatalogUsageRegistry();
    registry.register(usages);
    const logo = await addMedia(media);
    const line = await lines.create({
      name: 'MSC Cruceros',
      logoMediaId: logo.id,
      tipsPrepaidPerNightUsd: null,
      tipsOnboardPerNightUsd: null,
      tipsNotes: null,
    });
    const photos = await Promise.all([1, 2, 3, 4].map(() => addPhoto(media)));
    photoId = photos[0]!.id;
    const ship = await ships.create(
      meravigliaInput(
        line.id,
        photos.map((p) => p.id),
      ),
    );
    path = `/api/v1/admin/ships/${ship.id}/cabin-categories`;
    t = await createAdminTestApp({
      controllers: [AdminCabinCategoriesController],
      providers: [
        MediaLookupService,
        ListCabinCategoriesUseCase,
        CreateCabinCategoryUseCase,
        UpdateCabinCategoryUseCase,
        SetCabinCategoryActiveUseCase,
        DeleteCabinCategoryUseCase,
        ReorderCabinCategoriesUseCase,
        { provide: CatalogUsageRegistry, useValue: registry },
        { provide: MEDIA_REPOSITORY, useValue: media },
        { provide: SHIP_REPOSITORY, useValue: ships },
        { provide: CABIN_CATEGORY_REPOSITORY, useValue: cabins },
      ],
    });
  });

  afterAll(() => t.app.close());

  const interior = () => ({
    name: 'Interior',
    description: 'Camas individuales o doble, TV interactiva, caja fuerte y minibar.',
    sizeMinM2: '17',
    sizeMaxM2: '22',
    mediaId: photoId,
  });

  it('exige sesión (401) y catalogs.manage (403)', async () => {
    await t.http().get(path).expect(401);
    await t.http('AGENTE').get(path).expect(403);
    await t.http('AGENTE').post(path).send(interior()).expect(403);
  });

  it('crea la categoría con descripción, tamaño y foto', async () => {
    const res = await t.http('ADMIN').post(path).send(interior()).expect(201);
    expect(cabinCategorySchema.parse(res.body)).toMatchObject({
      name: 'Interior',
      sizeMinM2: '17',
      sizeMaxM2: '22',
      media: { id: photoId },
      isActive: true,
    });
    const dup = await t.http('ADMIN').post(path).send(interior()).expect(409);
    expect(dup.body.message).toBe('Este barco ya tiene una categoría con ese nombre.');
  });

  it.each([
    [{ name: '' }, 'Escribe el nombre de la categoría.'],
    [{ name: 'x'.repeat(81) }, 'El nombre admite hasta 80 caracteres.'],
    [{ sizeMinM2: '12345' }, 'Tamaño mínimo (m²): escribe un número'],
    [{ sizeMaxM2: '-1' }, 'Tamaño máximo (m²): escribe un número'],
  ])('valida la entrada (400): %p', async (patch, message) => {
    const res = await t
      .http('ADMIN')
      .post(path)
      .send({ ...interior(), name: 'Otra', ...patch })
      .expect(400);
    expect(res.body.message.join(' ')).toContain(message);
  });

  it('tamaño máximo menor que el mínimo → 400', async () => {
    const res = await t
      .http('ADMIN')
      .post(path)
      .send({ ...interior(), name: 'Suite', sizeMinM2: '30', sizeMaxM2: '20' })
      .expect(400);
    expect(res.body.message).toBe('El tamaño máximo debe ser mayor o igual que el mínimo.');
  });

  it('reordena, edita y con tarifas solo se desactiva (criterio 2)', async () => {
    const suite = cabinCategorySchema.parse(
      (
        await t
          .http('ADMIN')
          .post(path)
          .send({ ...interior(), name: 'Suite', mediaId: null })
          .expect(201)
      ).body,
    );
    const list = cabinCategoryListResponseSchema.parse(
      (await t.http('ADMIN').get(path).expect(200)).body,
    );
    const ids = list.data.map((c) => c.id).reverse();
    await t.http('ADMIN').put(`${path}/order`).send({ ids }).expect(204);
    const reordered = (await t.http('ADMIN').get(path).expect(200)).body.data;
    expect(reordered.map((c: { name: string }) => c.name)).toEqual(['Suite', 'Interior']);

    const edited = await t
      .http('ADMIN')
      .put(`${path}/${suite.id}`)
      .send({ ...interior(), name: 'Suite Yacht Club', mediaId: null })
      .expect(200);
    expect(edited.body.name).toBe('Suite Yacht Club');

    usages.set('cabin_category', suite.id, 2);
    const res = await t.http('ADMIN').delete(`${path}/${suite.id}`).expect(409);
    expect(res.body.message).toBe('Está en uso en 2 paquetes; puedes desactivarla.');
    await t.http('ADMIN').patch(`${path}/${suite.id}/active`).send({ isActive: false }).expect(200);
    expect(t.audit.actions()).toEqual(
      expect.arrayContaining(['cabin_category.reorder', 'cabin_category.deactivate']),
    );
  });

  it('sin uso se elimina; inexistente → 404', async () => {
    const list = (await t.http('ADMIN').get(path).expect(200)).body.data as { id: string }[];
    const interiorId = list.find((c) => !usages.counts.has(`cabin_category:${c.id}`))!.id;
    await t.http('ADMIN').delete(`${path}/${interiorId}`).expect(204);
    await t.http('ADMIN').delete(`${path}/${interiorId}`).expect(404);
    await t.http('ADMIN').get('/api/v1/admin/ships/no-existe/cabin-categories').expect(404);
  });
});
