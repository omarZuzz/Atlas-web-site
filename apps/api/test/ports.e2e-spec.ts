import { portListResponseSchema, portOptionsResponseSchema, portSchema } from '@atlas/shared';
import { CatalogUsageRegistry } from '../src/modules/catalogs/application/catalog-usage.registry.js';
import { CreatePortUseCase } from '../src/modules/catalogs/application/create-port.use-case.js';
import { DeletePortUseCase } from '../src/modules/catalogs/application/delete-port.use-case.js';
import { GetPortUseCase } from '../src/modules/catalogs/application/get-port.use-case.js';
import { ListPortsUseCase } from '../src/modules/catalogs/application/list-ports.use-case.js';
import { SetPortActiveUseCase } from '../src/modules/catalogs/application/set-port-active.use-case.js';
import { SuggestPortsUseCase } from '../src/modules/catalogs/application/suggest-ports.use-case.js';
import { UpdatePortUseCase } from '../src/modules/catalogs/application/update-port.use-case.js';
import type { CatalogEntity } from '../src/modules/catalogs/domain/catalog-usage.js';
import { PORT_REPOSITORY } from '../src/modules/catalogs/domain/port.js';
import { AdminPortsController } from '../src/modules/catalogs/interface/admin-ports.controller.js';
import { MediaLookupService } from '../src/modules/media/application/media-lookup.service.js';
import { MEDIA_REPOSITORY } from '../src/modules/media/domain/media-file.js';
import { addMedia, addPhoto, InMemoryPorts } from './fakes/catalog-fakes.js';
import { FakeUsages } from './fakes/destination-fakes.js';
import { InMemoryMedia } from './fakes/media-fakes.js';
import { createAdminTestApp, type AdminTestApp } from './support/admin-test-app.js';

/** HU-CRU-04 por HTTP, con repositorios en memoria. */
describe('Puertos (e2e)', () => {
  let t: AdminTestApp;
  let photoIds: string[] = [];
  let logoId = '';
  const ports = new InMemoryPorts();
  const media = new InMemoryMedia();
  const usages = new FakeUsages<CatalogEntity>();
  const PORTS = '/api/v1/admin/ports';

  beforeAll(async () => {
    const registry = new CatalogUsageRegistry();
    registry.register(usages);
    logoId = (await addMedia(media)).id;
    photoIds = (await Promise.all([1, 2, 3, 4, 5, 6].map(() => addPhoto(media)))).map((p) => p.id);
    t = await createAdminTestApp({
      controllers: [AdminPortsController],
      providers: [
        MediaLookupService,
        ListPortsUseCase,
        SuggestPortsUseCase,
        GetPortUseCase,
        CreatePortUseCase,
        UpdatePortUseCase,
        SetPortActiveUseCase,
        DeletePortUseCase,
        { provide: CatalogUsageRegistry, useValue: registry },
        { provide: MEDIA_REPOSITORY, useValue: media },
        { provide: PORT_REPOSITORY, useValue: ports },
      ],
    });
  });

  afterAll(() => t.app.close());

  const barcelona = () => ({
    name: 'Barcelona',
    countryCode: 'es',
    shortDescription: null,
    mapUrl: 'https://maps.app.goo.gl/barcelona',
    mediaIds: photoIds.slice(0, 2),
  });

  it('exige sesión (401) y catalogs.manage (403); el buscador acepta packages.edit', async () => {
    await t.http().get(PORTS).expect(401);
    await t.http('AGENTE').get(PORTS).expect(403);
    await t.http('AGENTE').post(PORTS).send(barcelona()).expect(403);
    await t.http('AGENTE').get(`${PORTS}/options`).expect(200);
  });

  it('crea el puerto con el país en mayúsculas y su carrusel en orden', async () => {
    const res = await t.http('ADMIN').post(PORTS).send(barcelona()).expect(201);
    expect(portSchema.parse(res.body)).toMatchObject({
      name: 'Barcelona',
      countryCode: 'ES',
      images: [{ id: photoIds[0] }, { id: photoIds[1] }],
    });
    const dup = await t
      .http('ADMIN')
      .post(PORTS)
      .send({ ...barcelona(), name: 'barcelona' })
      .expect(409);
    expect(dup.body.message).toBe(
      'Ya existe el puerto «Barcelona» en España. Búscalo en la lista.',
    );
    await t
      .http('ADMIN')
      .post(PORTS)
      .send({ ...barcelona(), countryCode: 'VE' })
      .expect(201);
    expect(t.audit.actions()).toContain('port.create');
  });

  it.each([
    [{ countryCode: 'XX' }, 'Elige el país de la lista.'],
    [{ mapUrl: 'no es url' }, 'El enlace al mapa debe ser una URL'],
    [{ shortDescription: 'x'.repeat(601) }, 'La descripción corta admite hasta 600 caracteres.'],
    [{ name: '' }, 'Escribe el nombre del puerto.'],
  ])('valida la entrada (400): %p', async (patch, message) => {
    const res = await t
      .http('ADMIN')
      .post(PORTS)
      .send({ ...barcelona(), name: 'Otro', ...patch })
      .expect(400);
    expect(res.body.message.join(' ')).toContain(message);
  });

  it.each([
    [[], 'Faltan 1 imagen(es): el mínimo es 1.'],
    [() => photoIds.slice(0, 6), 'Sobran 1 imagen(es): el máximo es 5.'],
    [() => [logoId], '1 archivo(s) del carrusel no son fotos JPG, PNG o WEBP de hasta 8 MB.'],
  ])('imágenes: 1 a 5 fotos (422) · %#', async (ids, message) => {
    const mediaIds = typeof ids === 'function' ? ids() : ids;
    const res = await t
      .http('ADMIN')
      .post(PORTS)
      .send({ ...barcelona(), name: 'Miami', countryCode: 'US', mediaIds })
      .expect(422);
    expect(res.body.message).toBe(message);
  });

  it('criterio 1: sugiere por nombre sin mayúsculas ni tildes; inactivos no salen', async () => {
    await t
      .http('ADMIN')
      .post(PORTS)
      .send({ ...barcelona(), name: 'Mónaco', countryCode: 'MC' })
      .expect(201);
    const res = await t.http('AGENTE').get(`${PORTS}/options?search=MONA`).expect(200);
    const options = portOptionsResponseSchema.parse(res.body).data;
    expect(options).toEqual([{ id: expect.any(String), name: 'Mónaco', countryCode: 'MC' }]);
    await t
      .http('ADMIN')
      .patch(`${PORTS}/${options[0]!.id}/active`)
      .send({ isActive: false })
      .expect(200);
    expect((await t.http('AGENTE').get(`${PORTS}/options?search=mona`)).body.data).toEqual([]);
  });

  it('edita y reordena el carrusel', async () => {
    const list = portListResponseSchema.parse(
      (await t.http('ADMIN').get(`${PORTS}?search=barcelona&status=active`).expect(200)).body,
    );
    const id = list.data[0]!.id;
    const mediaIds = [photoIds[2]!, photoIds[0]!];
    const res = await t
      .http('ADMIN')
      .put(`${PORTS}/${id}`)
      .send({ ...barcelona(), mediaIds })
      .expect(200);
    expect(portSchema.parse(res.body).images.map((m) => m.id)).toEqual(mediaIds);
  });

  it('criterio 3: usado en itinerarios no se elimina (409); sin uso, sí', async () => {
    const list = portListResponseSchema.parse(
      (await t.http('ADMIN').get(`${PORTS}?search=barcelona`).expect(200)).body,
    );
    const [used, free] = list.data;
    usages.set('port', used!.id, 4);
    const res = await t.http('ADMIN').delete(`${PORTS}/${used!.id}`).expect(409);
    expect(res.body.message).toBe('Está en uso en 4 paquetes; puedes desactivarlo.');
    await t.http('ADMIN').delete(`${PORTS}/${free!.id}`).expect(204);
    await t.http('ADMIN').get(`${PORTS}/${free!.id}`).expect(404);
  });
});
