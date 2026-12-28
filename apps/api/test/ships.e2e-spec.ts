import { shipListResponseSchema, shipSchema } from '@atlas/shared';
import { CatalogUsageRegistry } from '../src/modules/catalogs/application/catalog-usage.registry.js';
import { CreateShipUseCase } from '../src/modules/catalogs/application/create-ship.use-case.js';
import { DeleteShipUseCase } from '../src/modules/catalogs/application/delete-ship.use-case.js';
import { CatalogLookupService } from '../src/modules/catalogs/application/catalog-lookup.service.js';
import { GetShipPreviewUseCase } from '../src/modules/catalogs/application/get-ship-preview.use-case.js';
import { GetShipUseCase } from '../src/modules/catalogs/application/get-ship.use-case.js';
import { ListShipOptionsUseCase } from '../src/modules/catalogs/application/list-ship-options.use-case.js';
import { ListShipsUseCase } from '../src/modules/catalogs/application/list-ships.use-case.js';
import { SetShipActiveUseCase } from '../src/modules/catalogs/application/set-ship-active.use-case.js';
import { UpdateShipUseCase } from '../src/modules/catalogs/application/update-ship.use-case.js';
import type { CatalogEntity } from '../src/modules/catalogs/domain/catalog-usage.js';
import { CRUISE_LINE_REPOSITORY } from '../src/modules/catalogs/domain/cruise-line.js';
import { PLAIN_TEXT_SANITIZER } from '../src/shared/text/plain-text-sanitizer.js';
import { SHIP_REPOSITORY } from '../src/modules/catalogs/domain/ship.js';
import { SanitizeHtmlPlainTextSanitizer } from '../src/shared/text/sanitize-html-plain-text.sanitizer.js';
import { AdminShipsController } from '../src/modules/catalogs/interface/admin-ships.controller.js';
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

/** HU-CRU-02 por HTTP, con repositorios en memoria. */
describe('Barcos (e2e)', () => {
  let t: AdminTestApp;
  let lineId = '';
  let photoIds: string[] = [];
  const lines = new InMemoryCruiseLines();
  const cabins = new InMemoryCabinCategories();
  const ships = new InMemoryShips(lines, cabins);
  const media = new InMemoryMedia();
  const usages = new FakeUsages<CatalogEntity>();
  const SHIPS = '/api/v1/admin/ships';

  beforeAll(async () => {
    const registry = new CatalogUsageRegistry();
    registry.register(usages);
    const logo = await addMedia(media);
    lineId = (
      await lines.create({
        name: 'MSC Cruceros',
        logoMediaId: logo.id,
        tipsPrepaidPerNightUsd: null,
        tipsOnboardPerNightUsd: null,
        tipsNotes: null,
      })
    ).id;
    photoIds = (await Promise.all([1, 2, 3, 4, 5].map(() => addPhoto(media)))).map((p) => p.id);
    t = await createAdminTestApp({
      controllers: [AdminShipsController],
      providers: [
        MediaLookupService,
        ListShipsUseCase,
        ListShipOptionsUseCase,
        GetShipUseCase,
        CreateShipUseCase,
        UpdateShipUseCase,
        SetShipActiveUseCase,
        DeleteShipUseCase,
        GetShipPreviewUseCase,
        // La vista previa real se prueba en packages-general; aquí solo el permiso y el 404.
        { provide: CatalogLookupService, useValue: { shipPreview: () => Promise.resolve(null) } },
        { provide: CatalogUsageRegistry, useValue: registry },
        { provide: MEDIA_REPOSITORY, useValue: media },
        { provide: CRUISE_LINE_REPOSITORY, useValue: lines },
        { provide: SHIP_REPOSITORY, useValue: ships },
        { provide: PLAIN_TEXT_SANITIZER, useClass: SanitizeHtmlPlainTextSanitizer },
      ],
    });
  });

  afterAll(() => t.app.close());

  const meraviglia = () => meravigliaInput(lineId, photoIds.slice(0, 4));

  it('exige sesión (401) y catalogs.manage (403); el selector acepta packages.edit', async () => {
    await t.http().get(SHIPS).expect(401);
    await t.http('AGENTE').get(SHIPS).expect(403);
    await t.http('AGENTE').post(SHIPS).send(meraviglia()).expect(403);
    await t.http('AGENTE').get(`${SHIPS}/options`).expect(200);
    // La vista previa del paquete también acepta packages.edit.
    await t.http().get(`${SHIPS}/no-existe/preview`).expect(401);
    await t.http('AGENTE').get(`${SHIPS}/no-existe/preview`).expect(404);
  });

  it('crea MSC Meraviglia: ratio 38:1 calculado y galería con una portada', async () => {
    const res = await t
      .http('ADMIN')
      .post(SHIPS)
      .send({ ...meraviglia(), lengthFt: '1036.00', videoUrl: 'https://youtu.be/abc123XYZ' })
      .expect(201);
    const ship = shipSchema.parse(res.body);
    expect(ship).toMatchObject({
      name: 'MSC Meraviglia',
      spaceRatio: 38,
      imageCount: 4,
      lengthFt: '1036.00',
      cruiseLine: { id: lineId, name: 'MSC Cruceros' },
      cover: { id: photoIds[0] },
    });
    expect(ship.images.map((image) => image.media.id)).toEqual(photoIds.slice(0, 4));
    expect(t.audit.actions()).toContain('ship.create');

    const dup = await t.http('ADMIN').post(SHIPS).send(meraviglia()).expect(409);
    expect(dup.body.message).toBe('Esa naviera ya tiene un barco con ese nombre.');
  });

  it.each([
    [{ videoUrl: 'https://example.com/video' }, 'El video debe ser un enlace de YouTube o Vimeo.'],
    [{ yearBuilt: 1949 }, 'El año de construcción debe ser 1950 o posterior.'],
    [{ tonnage: 0 }, 'El tonelaje debe ser mayor que 0.'],
    [{ maxPassengers: 0 }, 'La capacidad de pasajeros debe ser mayor que 0.'],
    [{ beamFt: '12.345' }, 'Manga (pies): escribe un número'],
    [{ name: '' }, 'Escribe el nombre del barco.'],
  ])('valida la entrada (400): %p', async (patch, message) => {
    const res = await t
      .http('ADMIN')
      .post(SHIPS)
      .send({ ...meraviglia(), name: 'Otro', ...patch })
      .expect(400);
    expect(res.body.message.join(' ')).toContain(message);
  });

  it('D-86: fluvial sin tonelaje → 201 sin ratio; marítimo sin tonelaje → 400', async () => {
    const river = await t
      .http('ADMIN')
      .post(SHIPS)
      .send({ ...meraviglia(), name: 'Emerald Liberté', cruiseType: 'RIVER', tonnage: null })
      .expect(201);
    expect(shipSchema.parse(river.body)).toMatchObject({
      cruiseType: 'RIVER',
      tonnage: null,
      spaceRatio: null,
    });
    // Se borra para no alterar el orden del listado en las pruebas siguientes.
    ships.rows.delete(shipSchema.parse(river.body).id);

    const maritime = await t
      .http('ADMIN')
      .post(SHIPS)
      .send({ ...meraviglia(), name: 'MSC Seashore', tonnage: null })
      .expect(400);
    expect(maritime.body.message).toBe(
      'Escribe el tonelaje: es obligatorio en los barcos marítimos.',
    );

    const unknown = await t
      .http('ADMIN')
      .post(SHIPS)
      .send({ ...meraviglia(), name: 'MSC Seashore', cruiseType: 'LAKE' })
      .expect(400);
    expect(unknown.body.message.join(' ')).toContain('Elige si el barco es marítimo o fluvial.');
  });

  it('galería con 3 fotos → 422 "Faltan 1 foto(s): el mínimo es 4"', async () => {
    const res = await t
      .http('ADMIN')
      .post(SHIPS)
      .send({ ...meraviglia(), name: 'MSC Seaview', images: meraviglia().images.slice(0, 3) })
      .expect(422);
    expect(res.body.message).toBe('Faltan 1 foto(s): el mínimo es 4.');
  });

  it('renovación anterior a la construcción → 400', async () => {
    const res = await t
      .http('ADMIN')
      .post(SHIPS)
      .send({ ...meraviglia(), name: 'MSC Seaview', yearRenovated: 2016 })
      .expect(400);
    expect(res.body.message).toBe(
      'El año de renovación debe ser igual o posterior al de construcción.',
    );
  });

  it('edita la galería: cambia el orden y la portada', async () => {
    const list = await t.http('ADMIN').get(`${SHIPS}?cruiseLineId=${lineId}`).expect(200);
    const id = shipListResponseSchema.parse(list.body).data[0]!.id;
    const images = [photoIds[4]!, photoIds[2]!, photoIds[1]!, photoIds[0]!].map((mediaId, i) => ({
      mediaId,
      isCover: i === 1,
    }));
    const res = await t
      .http('ADMIN')
      .put(`${SHIPS}/${id}`)
      .send({ ...meraviglia(), images })
      .expect(200);
    const ship = shipSchema.parse(res.body);
    expect(ship.images.map((image) => image.media.id)).toEqual(images.map((i) => i.mediaId));
    expect(ship.cover?.id).toBe(photoIds[2]);
  });

  it('D-36: sin categorías activas no está en el selector; con una, sí', async () => {
    const list = await t.http('ADMIN').get(SHIPS).expect(200);
    const id = shipListResponseSchema.parse(list.body).data[0]!.id;
    expect((await t.http('ADMIN').get(`${SHIPS}/options`).expect(200)).body.data).toEqual([]);
    await cabins.create(
      id,
      { name: 'Interior', description: null, sizeMinM2: null, sizeMaxM2: null, mediaId: null },
      0,
    );
    const options = await t.http('AGENTE').get(`${SHIPS}/options?cruiseLineId=${lineId}`);
    expect(options.body.data).toEqual([{ id, name: 'MSC Meraviglia' }]);
  });

  it('en uso por paquetes no se elimina (409); se desactiva y sale del selector', async () => {
    const list = await t.http('ADMIN').get(SHIPS).expect(200);
    const id = shipListResponseSchema.parse(list.body).data[0]!.id;
    usages.set('ship', id, 3);
    const res = await t.http('ADMIN').delete(`${SHIPS}/${id}`).expect(409);
    expect(res.body.message).toBe('Está en uso en 3 paquetes; puedes desactivarlo.');
    await t.http('ADMIN').patch(`${SHIPS}/${id}/active`).send({ isActive: false }).expect(200);
    expect((await t.http('ADMIN').get(`${SHIPS}/options`).expect(200)).body.data).toEqual([]);
    expect(t.audit.actions()).toContain('ship.deactivate');
    await t.http('ADMIN').get(`${SHIPS}/no-existe`).expect(404);
  });
});
