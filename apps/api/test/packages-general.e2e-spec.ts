import {
  packageDetailSchema,
  packageListResponseSchema,
  packagePublishCheckSchema,
  toBusinessDateTime,
  slugCheckResponseSchema,
} from '@atlas/shared';
import { CatalogLookupService } from '../src/modules/catalogs/application/catalog-lookup.service.js';
import { ConditionTemplatesService } from '../src/modules/catalogs/application/condition-templates.service.js';
import { CatalogUsageRegistry } from '../src/modules/catalogs/application/catalog-usage.registry.js';
import { HighlightCardsService } from '../src/modules/catalogs/application/highlight-cards.service.js';
import { HIGHLIGHT_CARD_REPOSITORY } from '../src/modules/catalogs/domain/highlight-card.js';
import {
  GetPackageCruiseLineDefaultsUseCase,
  SavePackageHighlightsUseCase,
  SavePackageInclusionsUseCase,
  SavePackageTermsUseCase,
} from '../src/modules/packages/application/package-content.use-cases.js';
import { CABIN_CATEGORY_REPOSITORY } from '../src/modules/catalogs/domain/cabin-category.js';
import { CANCELLATION_POLICY_REPOSITORY } from '../src/modules/catalogs/domain/cancellation-policy.js';
import { CONDITION_TEMPLATE_REPOSITORY } from '../src/modules/catalogs/domain/condition-template.js';
import { CRUISE_LINE_REPOSITORY } from '../src/modules/catalogs/domain/cruise-line.js';
import {
  CRUISE_LINE_INCLUSION_REPOSITORY,
  INCLUSION_ITEM_REPOSITORY,
} from '../src/modules/catalogs/domain/inclusion-item.js';
import { PORT_REPOSITORY } from '../src/modules/catalogs/domain/port.js';
import { SHIP_REPOSITORY } from '../src/modules/catalogs/domain/ship.js';
import { DestinationLookupService } from '../src/modules/destinations/application/destination-lookup.service.js';
import { REGION_REPOSITORY } from '../src/modules/destinations/domain/region.js';
import { SPECIAL_EVENT_REPOSITORY } from '../src/modules/destinations/domain/special-event.js';
import { MediaLookupService } from '../src/modules/media/application/media-lookup.service.js';
import { MEDIA_REPOSITORY } from '../src/modules/media/domain/media-file.js';
import { CheckPackageSlugUseCase } from '../src/modules/packages/application/check-package-slug.use-case.js';
import { CreatePackageUseCase } from '../src/modules/packages/application/create-package.use-case.js';
import { DuplicatePackageUseCase } from '../src/modules/packages/application/duplicate-package.use-case.js';
import { GetPackageUseCase } from '../src/modules/packages/application/get-package.use-case.js';
import { ListPackagesUseCase } from '../src/modules/packages/application/list-packages.use-case.js';
import { SavePackageDeparturesUseCase } from '../src/modules/packages/application/save-package-departures.use-case.js';
import { SavePackageFaresUseCase } from '../src/modules/packages/application/save-package-fares.use-case.js';
import { SavePackageGeneralUseCase } from '../src/modules/packages/application/save-package-general.use-case.js';
import { SavePackageItineraryUseCase } from '../src/modules/packages/application/save-package-itinerary.use-case.js';
import { SavePackageRouteUseCase } from '../src/modules/packages/application/save-package-route.use-case.js';
import { SavePackageTravelUseCase } from '../src/modules/packages/application/save-package-travel.use-case.js';
import { PACKAGE_REPOSITORY } from '../src/modules/packages/domain/package.js';
import { AdminPackagesController } from '../src/modules/packages/interface/admin-packages.controller.js';
import { ROLE_PERMISSION_REPOSITORY } from '../src/modules/roles/domain/role-permission.repository.js';
import { PLAIN_TEXT_SANITIZER } from '../src/shared/text/plain-text-sanitizer.js';
import { SanitizeHtmlPlainTextSanitizer } from '../src/shared/text/sanitize-html-plain-text.sanitizer.js';
import {
  MSC_TIERS,
  InMemoryCabinCategories,
  InMemoryCancellationPolicies,
  InMemoryConditionTemplates,
  InMemoryCruiseLineInclusions,
  InMemoryCruiseLines,
  InMemoryHighlightCards,
  InMemoryInclusionItems,
  InMemoryPorts,
  InMemoryShips,
  addMedia,
  addPhoto,
  meravigliaInput,
} from './fakes/catalog-fakes.js';
import { InMemoryRegions, InMemorySpecialEvents } from './fakes/destination-fakes.js';
import { InMemoryMedia } from './fakes/media-fakes.js';
import { InMemoryPackages } from './fakes/package-fakes.js';
import { InMemoryRolePermissions } from './fakes/roles-fakes.js';
import { packageStatusProviders } from './support/package-providers.js';
import { createAdminTestApp, type AdminTestApp } from './support/admin-test-app.js';

/** HU-CRU-10 · Datos generales del paquete por HTTP (ejemplo MSC Meraviglia). */
describe('Paquetes · datos generales (e2e)', () => {
  let t: AdminTestApp;
  const media = new InMemoryMedia();
  const lines = new InMemoryCruiseLines();
  const cabins = new InMemoryCabinCategories();
  const ships = new InMemoryShips(lines, cabins);
  const ports = new InMemoryPorts();
  const policies = new InMemoryCancellationPolicies();
  const items = new InMemoryInclusionItems();
  const lineInclusions = new InMemoryCruiseLineInclusions();
  const templates = new InMemoryConditionTemplates();
  const regions = new InMemoryRegions();
  const events = new InMemorySpecialEvents();
  const packages = new InMemoryPackages();
  const rolePermissions = new InMemoryRolePermissions();
  const PACKAGES = '/api/v1/admin/packages';
  const ids = { ship: '', inactiveShip: '', region: '', port: '', item: '', photo: '', pdf: '' };

  beforeAll(async () => {
    const logo = await addMedia(media);
    const line = await lines.create({
      name: 'MSC Cruceros',
      logoMediaId: logo.id,
      tipsPrepaidPerNightUsd: '16',
      tipsOnboardPerNightUsd: '18',
      tipsNotes: null,
    });
    const photos = await Promise.all([1, 2, 3, 4].map(() => addPhoto(media)));
    const ship = await ships.create(
      meravigliaInput(
        line.id,
        photos.map((photo) => photo.id),
      ),
    );
    await cabins.create(
      ship.id,
      { name: 'Interior', description: null, sizeMinM2: null, sizeMaxM2: null, mediaId: null },
      0,
    );
    const inactive = await ships.create({ ...meravigliaInput(line.id, []), name: 'Sin cabinas' });
    await policies.create(line.id, {
      name: 'Menos de 15 noches',
      minNights: null,
      maxNights: 14,
      isActive: true,
      tiers: MSC_TIERS.map((tier) => ({ ...tier })),
    });
    const item = await items.create({
      label: 'Propinas de naviera',
      icon: null,
      suggestedType: 'BOTH',
    });
    await lineInclusions.replace(line.id, [
      { inclusionItemId: item.id, kind: 'EXCLUDED', detail: 'USD 16 por persona por noche' },
    ]);
    await templates.saveGeneral('Documentos:\n- Pasaporte vigente 6 meses');
    const region = await regions.create({ name: 'Caribe', slug: 'caribe', sortOrder: 0 });
    const port = await ports.create({
      name: 'Miami',
      countryCode: 'US',
      shortDescription: null,
      mapUrl: null,
      mediaIds: [photos[0]!.id],
    });
    const pdf = await addMedia(media, { mimeType: 'application/pdf', sizeBytes: 500_000 });
    Object.assign(ids, {
      ship: ship.id,
      inactiveShip: inactive.id,
      region: region.id,
      port: port.id,
      item: item.id,
      photo: photos[1]!.id,
      pdf: pdf.id,
    });

    t = await createAdminTestApp({
      controllers: [AdminPackagesController],
      providers: [
        ListPackagesUseCase,
        CheckPackageSlugUseCase,
        CreatePackageUseCase,
        DuplicatePackageUseCase,
        GetPackageUseCase,
        SavePackageGeneralUseCase,
        SavePackageDeparturesUseCase,
        SavePackageFaresUseCase,
        SavePackageItineraryUseCase,
        SavePackageTravelUseCase,
        SavePackageRouteUseCase,
        GetPackageCruiseLineDefaultsUseCase,
        SavePackageInclusionsUseCase,
        SavePackageHighlightsUseCase,
        SavePackageTermsUseCase,
        HighlightCardsService,
        CatalogUsageRegistry,
        { provide: HIGHLIGHT_CARD_REPOSITORY, useValue: new InMemoryHighlightCards() },
        CatalogLookupService,
        ConditionTemplatesService,
        DestinationLookupService,
        MediaLookupService,
        { provide: PACKAGE_REPOSITORY, useValue: packages },
        ...packageStatusProviders(packages),
        { provide: MEDIA_REPOSITORY, useValue: media },
        { provide: CRUISE_LINE_REPOSITORY, useValue: lines },
        { provide: SHIP_REPOSITORY, useValue: ships },
        { provide: CABIN_CATEGORY_REPOSITORY, useValue: cabins },
        { provide: PORT_REPOSITORY, useValue: ports },
        { provide: CANCELLATION_POLICY_REPOSITORY, useValue: policies },
        { provide: INCLUSION_ITEM_REPOSITORY, useValue: items },
        { provide: CRUISE_LINE_INCLUSION_REPOSITORY, useValue: lineInclusions },
        { provide: CONDITION_TEMPLATE_REPOSITORY, useValue: templates },
        { provide: REGION_REPOSITORY, useValue: regions },
        { provide: SPECIAL_EVENT_REPOSITORY, useValue: events },
        { provide: PLAIN_TEXT_SANITIZER, useClass: SanitizeHtmlPlainTextSanitizer },
        { provide: ROLE_PERMISSION_REPOSITORY, useValue: rolePermissions },
      ],
    });
  });

  afterAll(() => t.app.close());

  const meraviglia = () => ({
    shipId: ids.ship,
    title: 'MSC Meraviglia – Caribe y Bahamas',
    regionId: ids.region,
    departurePortId: ids.port,
    durationNights: 7,
  });
  const read = async (id: string) =>
    packageDetailSchema.parse((await t.http('AGENTE').get(`${PACKAGES}/${id}`).expect(200)).body);
  const generalFrom = (detail: ReturnType<typeof packageDetailSchema.parse>) => ({
    updatedAt: detail.updatedAt,
    shipId: detail.ship.id,
    title: detail.title,
    slug: detail.slug,
    summary: detail.summary,
    description: detail.description,
    regionId: detail.region.id,
    departurePortId: detail.departurePort.id,
    specialEventId: detail.specialEvent?.id ?? null,
    durationDays: detail.durationDays,
    durationNights: detail.durationNights,
    durationIsManual: detail.durationIsManual,
    coverMediaId: detail.cover?.id ?? null,
    pdfMediaId: detail.pdf?.id ?? null,
    pdfUrl: detail.pdfUrl,
    badges: detail.badges,
    metaTitle: detail.metaTitle,
    metaDescription: detail.metaDescription,
  });

  it('exige sesión (401)', async () => {
    await t.http().get(PACKAGES).expect(401);
    await t.http().post(PACKAGES).send(meraviglia()).expect(401);
  });

  it('criterios 1 y 3: crea el borrador y copia propinas, condiciones, tramos e ítems', async () => {
    const created = await t.http('AGENTE').post(PACKAGES).send(meraviglia()).expect(201);
    const detail = await read(created.body.id);
    expect(detail).toMatchObject({
      status: 'INACTIVE',
      slug: 'msc-meraviglia-caribe-y-bahamas',
      durationDays: 8,
      durationNights: 7,
      summary: '',
      ship: { name: 'MSC Meraviglia', spaceRatio: 38, cruiseLine: { name: 'MSC Cruceros' } },
      region: { name: 'Caribe' },
      departurePort: { name: 'Miami', countryCode: 'US' },
      tips: { prepaidPerNightUsd: '16', onboardPerNightUsd: '18' },
      conditionsBody: 'Documentos:\n- Pasaporte vigente 6 meses',
      inclusions: [
        { label: 'Propinas de naviera', kind: 'EXCLUDED', detail: 'USD 16 por persona por noche' },
      ],
    });
    expect(detail.ship.cover).not.toBeNull();
    expect(detail.cancellationTiers).toHaveLength(6);
    expect(packages.rows.get(created.body.id)?.createdById).toBe('agente-1');
    expect(t.audit.entries.at(-1)).toMatchObject({ action: 'package.create', entity: 'packages' });
  });

  it('criterio 2: el slug repetido toma -2 y la verificación propone el siguiente libre', async () => {
    const second = await t.http('AGENTE').post(PACKAGES).send(meraviglia()).expect(201);
    expect((await read(second.body.id)).slug).toBe('msc-meraviglia-caribe-y-bahamas-2');
    const check = slugCheckResponseSchema.parse(
      (
        await t
          .http('AGENTE')
          .get(`${PACKAGES}/slug-check?slug=MSC Meraviglia – Caribe y Bahamas`)
          .expect(200)
      ).body,
    );
    expect(check).toEqual({
      slug: 'msc-meraviglia-caribe-y-bahamas',
      available: false,
      suggestion: 'msc-meraviglia-caribe-y-bahamas-3',
    });
    const list = packageListResponseSchema.parse(
      (await t.http('AGENTE').get(PACKAGES).expect(200)).body,
    );
    expect(list.meta.totalItems).toBe(2);
    expect(list.data[0]).toMatchObject({
      shipName: 'MSC Meraviglia',
      cruiseLineName: 'MSC Cruceros',
    });
  });

  it.each([
    [{ title: '' }, 'Escribe el título del paquete.'],
    [{ title: 'x'.repeat(121) }, 'El título admite hasta 120 caracteres.'],
    [{ durationNights: 0 }, 'Las noches deben ser un número entero de 1 a 365.'],
  ])('valida la creación (400): %p', async (patch, message) => {
    const res = await t
      .http('AGENTE')
      .post(PACKAGES)
      .send({ ...meraviglia(), ...patch })
      .expect(400);
    expect(res.body.message.join(' ')).toContain(message);
  });

  it('no crea con un barco sin categorías activas (422, D-36)', async () => {
    const res = await t
      .http('AGENTE')
      .post(PACKAGES)
      .send({ ...meraviglia(), shipId: ids.inactiveShip })
      .expect(422);
    expect(res.body.message).toContain('no tiene categorías de cabina activas');
  });

  it('guarda el paso 1 con etiquetas, portada y PDF; sanea la descripción', async () => {
    const id = [...packages.rows.keys()][0]!;
    const before = await read(id);
    const res = await t
      .http('AGENTE')
      .put(`${PACKAGES}/${id}/general`)
      .send({
        ...generalFrom(before),
        summary: '8 días por el Caribe desde Miami.',
        description: '<p>Zarpe desde Miami.</p>\n\n- Ocean Cay',
        badges: ['  Bebidas   incluidas ', 'Wifi'],
        coverMediaId: ids.photo,
        pdfMediaId: ids.pdf,
        metaTitle: 'MSC Meraviglia – Caribe y Bahamas',
      })
      .expect(200);
    const saved = packageDetailSchema.parse(res.body);
    expect(saved).toMatchObject({
      description: 'Zarpe desde Miami.\n\n- Ocean Cay',
      badges: ['Bebidas incluidas', 'Wifi'],
      cover: { id: ids.photo },
      pdf: { id: ids.pdf },
    });
    expect(saved.updatedAt).not.toBe(before.updatedAt);
    expect(t.audit.entries.at(-1)).toMatchObject({ action: 'package.general.update' });
  });

  it('RNF-CRU-15: el segundo guardado con el mismo updatedAt recibe 409', async () => {
    const id = [...packages.rows.keys()][0]!;
    const body = generalFrom(await read(id));
    await t
      .http('AGENTE')
      .put(`${PACKAGES}/${id}/general`)
      .send({ ...body, title: 'Primero' })
      .expect(200);
    const res = await t
      .http('AGENTE')
      .put(`${PACKAGES}/${id}/general`)
      .send({ ...body, title: 'Segundo' })
      .expect(409);
    expect(res.body.message).toContain('cambió mientras trabajabas');
  });

  it('rechaza slug ocupado (409 con sugerencia), noches > días y más de 4 etiquetas (400)', async () => {
    const [first, second] = [...packages.rows.keys()] as [string, string];
    const body = generalFrom(await read(second));
    const taken = await t
      .http('AGENTE')
      .put(`${PACKAGES}/${second}/general`)
      .send({ ...body, slug: (await read(first)).slug })
      .expect(409);
    expect(taken.body.message).toContain('«msc-meraviglia-caribe-y-bahamas-2»');
    const duration = await t
      .http('AGENTE')
      .put(`${PACKAGES}/${second}/general`)
      .send({ ...body, durationDays: 5, durationNights: 7 })
      .expect(400);
    expect(duration.body.message).toBe(
      'La duración no es válida: 5 día(s) y 7 noche(s). Las noches no pueden superar los días.',
    );
    await t
      .http('AGENTE')
      .put(`${PACKAGES}/${second}/general`)
      .send({ ...body, badges: ['a', 'b', 'c', 'd', 'e'] })
      .expect(400);
    await t
      .http('AGENTE')
      .put(`${PACKAGES}/${second}/general`)
      .send({ ...body, slug: 'Con Mayúsculas' })
      .expect(400);
  });

  it('un agente sin packages.edit recibe 403 al guardar', async () => {
    const id = [...packages.rows.keys()][0]!;
    const body = generalFrom(await read(id));
    rolePermissions.assignments.get('AGENTE')?.delete('packages.edit');
    try {
      await t.http('AGENTE').put(`${PACKAGES}/${id}/general`).send(body).expect(403);
    } finally {
      rolePermissions.assignments.get('AGENTE')?.add('packages.edit');
    }
  });

  it('HU-CRU-24: pestañas con contador, filtros combinables y alerta de 7 días', async () => {
    const make = async (title: string) =>
      (
        await t
          .http('AGENTE')
          .post(PACKAGES)
          .send({ ...meraviglia(), title })
          .expect(201)
      ).body.id as string;
    const day = 86_400_000;
    const soon = await make('Listado · vence pronto');
    const later = await make('Listado · vigente');
    const expired = await make('Listado · vencido');
    const trashed = await make('Listado · en papelera');
    const set = (id: string, patch: Record<string, unknown>) =>
      Object.assign(packages.rows.get(id)!, patch);
    set(soon, { status: 'PUBLISHED', saleDeadlineAt: new Date(Date.now() + 3 * day) });
    set(later, { status: 'PUBLISHED', saleDeadlineAt: new Date(Date.now() + 30 * day) });
    set(expired, { status: 'EXPIRED', saleDeadlineAt: new Date(Date.now() - day) });
    set(trashed, { status: 'TRASHED' });
    const list = async (query: string) =>
      packageListResponseSchema.parse(
        (await t.http('AGENTE').get(`${PACKAGES}?${query}`).expect(200)).body,
      );

    const all = await list('search=Listado');
    expect(all.counts).toEqual({ ALL: 3, PUBLISHED: 2, INACTIVE: 1, TRASHED: 1 });
    expect(all.data.map((row) => row.id)).not.toContain(trashed);
    expect((await list('search=Listado&tab=TRASHED')).data.map((row) => row.id)).toEqual([trashed]);

    const expiring = await list('search=Listado&validity=EXPIRING');
    expect(expiring.data.map((row) => row.id)).toEqual([soon]);
    expect(expiring.data[0]).toMatchObject({
      status: 'PUBLISHED',
      expiringSoon: true,
      cruiseLineName: 'MSC Cruceros',
      shipName: 'MSC Meraviglia',
    });
    expect(expiring.data[0]?.createdByName).toEqual(expect.any(String));
    expect((await list('search=Listado&validity=EXPIRED')).data.map((row) => row.id)).toEqual([
      expired,
    ]);
    expect((await list('search=Listado&validity=CURRENT')).meta.totalItems).toBe(2);

    const lineId = (await ships.findById(ids.ship))!.cruiseLineId;
    expect((await list(`search=Listado&cruiseLineId=${lineId}`)).counts.ALL).toBe(3);
    expect((await list('search=Listado&cruiseLineId=otra')).counts.ALL).toBe(0);
    expect(
      (await list(`search=Listado&regionId=${ids.region}&tab=PUBLISHED`)).meta.totalItems,
    ).toBe(2);
    expect(
      (await list(`search=Listado&createdFrom=2020-01-01&createdTo=2020-12-31`)).counts.ALL,
    ).toBe(0);
    expect((await list(`search=Listado&createdFrom=2020-01-01`)).counts.ALL).toBe(3);

    await t
      .http('AGENTE')
      .get(`${PACKAGES}?createdFrom=2027-01-02&createdTo=2027-01-01`)
      .expect(400);
    await t.http('AGENTE').get(`${PACKAGES}?tab=PENDING`).expect(400);
    await t.http('AGENTE').get(`${PACKAGES}?createdFrom=01-01-2027`).expect(400);
  });

  describe('Publicar (HU-CRU-29 adaptada, D-63), paso 8 (D-64) y editar un publicado (HU-CRU-25)', () => {
    const day = 86_400_000;
    const santiago = (at: Date) => toBusinessDateTime(at);
    const ready = async (title: string) => {
      const id = (
        await t
          .http('AGENTE')
          .post(PACKAGES)
          .send({ ...meraviglia(), title })
          .expect(201)
      ).body.id as string;
      const zarpe = new Date(Date.now() + 40 * day).toISOString().slice(0, 10);
      Object.assign(packages.rows.get(id)!, {
        summary: 'Siete noches por el Caribe.',
        description: 'Programa con zarpe desde Miami.',
        departures: [
          {
            id: `dep-${id}`,
            departureDate: zarpe,
            returnDate: zarpe,
            priceFromUsd: '799.00',
            taxesUsd: null,
            capacity: null,
            status: 'ACTIVE',
            saleClosesAt: null,
          },
        ],
        itineraryDays: ['PORT', 'AT_SEA', 'PORT'].map((dayType) => ({
          dayType,
          portId: dayType === 'PORT' ? ids.port : null,
          arrivalTime: null,
          departureTime: null,
          note: null,
          imageMediaId: null,
          descriptionOverride: null,
        })),
      });
      return { id, zarpe };
    };
    const schedule = (
      id: string,
      body: Record<string, unknown>,
      role: 'ADMIN' | 'AGENTE' = 'AGENTE',
    ) => t.http(role).put(`${PACKAGES}/${id}/schedule`).send(body);

    it('un paquete nuevo devuelve la lista completa de faltantes con su paso', async () => {
      const id = (
        await t
          .http('AGENTE')
          .post(PACKAGES)
          .send({ ...meraviglia(), title: 'Faltantes' })
          .expect(201)
      ).body.id as string;
      const check = packagePublishCheckSchema.parse(
        (await t.http('AGENTE').get(`${PACKAGES}/${id}/publish-check`).expect(200)).body,
      );
      expect(check.ready).toBe(false);
      expect(check.issues.map(({ code, step }) => [code, step])).toEqual([
        ['SUMMARY_MISSING', 1],
        ['DESCRIPTION_MISSING', 1],
        ['NO_SELLABLE_DEPARTURE', 2],
        ['ITINERARY_MISSING', 3],
        ['DEADLINE_MISSING', 8],
      ]);
      const { updatedAt } = await read(id);
      const refused = await t
        .http('ADMIN')
        .post(`${PACKAGES}/${id}/publish`)
        .send({ updatedAt })
        .expect(422);
      expect(refused.body.message).toBe(
        'Faltan 5 cosas para publicar el paquete: revisa la lista en el formulario.',
      );
    });

    it('paso 8: guarda en UTC la hora de Santiago y valida formato y orden', async () => {
      const { id } = await ready('Paso 8');
      const detail = await read(id);
      await schedule(id, {
        updatedAt: detail.updatedAt,
        saleDeadlineAt: '05-01-2027 23:59',
        publishFrom: null,
      }).expect(400);
      await schedule(id, {
        updatedAt: detail.updatedAt,
        saleDeadlineAt: '2027-01-05T23:59',
        publishFrom: '2027-01-06T09:00',
      }).expect(422);
      const saved = packageDetailSchema.parse(
        (
          await schedule(id, {
            updatedAt: detail.updatedAt,
            saleDeadlineAt: '2027-01-05T23:59',
            publishFrom: null,
          }).expect(200)
        ).body,
      );
      expect(saved.saleDeadlineAt).toBe('2027-01-06T02:59:00.000Z');
      expect(t.audit.entries.at(-1)).toMatchObject({
        action: 'package.schedule.update',
        entity: 'packages',
      });
      await schedule(id, {
        updatedAt: '2020-01-01T00:00:00.000Z',
        saleDeadlineAt: null,
        publishFrom: null,
      }).expect(409);
    });

    it('publica un paquete completo; el agente no puede (403); con fecha programada no (422)', async () => {
      const { id, zarpe } = await ready('Completo');
      let detail = await read(id);
      detail = packageDetailSchema.parse(
        (
          await schedule(id, {
            updatedAt: detail.updatedAt,
            saleDeadlineAt: santiago(new Date(Date.now() + 30 * day)),
            publishFrom: santiago(new Date(Date.now() + 2 * day)),
          }).expect(200)
        ).body,
      );
      const check = packagePublishCheckSchema.parse(
        (await t.http('AGENTE').get(`${PACKAGES}/${id}/publish-check`).expect(200)).body,
      );
      expect(check).toMatchObject({ ready: true, issues: [] });
      expect(check.scheduledFor).toEqual(expect.any(String));
      await t
        .http('AGENTE')
        .post(`${PACKAGES}/${id}/publish`)
        .send({ updatedAt: detail.updatedAt })
        .expect(403);
      const scheduled = await t
        .http('ADMIN')
        .post(`${PACKAGES}/${id}/publish`)
        .send({ updatedAt: detail.updatedAt })
        .expect(422);
      expect(scheduled.body.message).toContain('publicación programada');

      detail = packageDetailSchema.parse(
        (
          await schedule(id, {
            updatedAt: detail.updatedAt,
            saleDeadlineAt: santiago(new Date(Date.now() + 30 * day)),
            publishFrom: null,
          }).expect(200)
        ).body,
      );
      const published = packageDetailSchema.parse(
        (
          await t
            .http('ADMIN')
            .post(`${PACKAGES}/${id}/publish`)
            .send({ updatedAt: detail.updatedAt })
            .expect(200)
        ).body,
      );
      expect(published.status).toBe('PUBLISHED');
      expect(packages.statusChanges.at(-1)).toMatchObject({
        packageId: id,
        from: 'DRAFT',
        to: 'PUBLISHED',
        userId: 'admin-1',
      });
      expect(t.audit.entries.at(-1)).toMatchObject({
        action: 'package.status.update',
        entity: 'packages',
        entityId: id,
      });
      expect(t.revalidator.packages.at(-1)).toBe(published.slug);

      // Fecha límite después de la última salida → faltante del paso 8.
      packages.rows.get(id)!.saleDeadlineAt = new Date(Date.parse(`${zarpe}T12:00:00Z`) + 3 * day);
      const late = packagePublishCheckSchema.parse(
        (await t.http('AGENTE').get(`${PACKAGES}/${id}/publish-check`).expect(200)).body,
      );
      expect(late.issues.map((issue) => issue.code)).toEqual(['DEADLINE_AFTER_LAST_DEPARTURE']);
    });

    it('editar un publicado se aplica de inmediato, revalida y el slug anterior redirige', async () => {
      const { id } = await ready('Publicado editable');
      let detail = await read(id);
      detail = packageDetailSchema.parse(
        (
          await schedule(id, {
            updatedAt: detail.updatedAt,
            saleDeadlineAt: santiago(new Date(Date.now() + 30 * day)),
            publishFrom: null,
          }).expect(200)
        ).body,
      );
      detail = packageDetailSchema.parse(
        (
          await t
            .http('ADMIN')
            .post(`${PACKAGES}/${id}/publish`)
            .send({ updatedAt: detail.updatedAt })
            .expect(200)
        ).body,
      );
      const oldSlug = detail.slug;
      const saved = packageDetailSchema.parse(
        (
          await t
            .http('AGENTE')
            .put(`${PACKAGES}/${id}/general`)
            .send({ ...generalFrom(detail), slug: 'publicado-nuevo-slug' })
            .expect(200)
        ).body,
      );
      expect(saved.slug).toBe('publicado-nuevo-slug');
      expect(packages.redirects.get(oldSlug)).toBe(id);
      expect(t.revalidator.packages.slice(-2)).toEqual(['publicado-nuevo-slug', oldSlug]);
      await schedule(id, {
        updatedAt: saved.updatedAt,
        saleDeadlineAt: null,
        publishFrom: null,
      }).expect(422);
    });
  });
});
