import {
  packageDetailSchema,
  packageListResponseSchema,
  packagePublishCheckSchema,
  toBusinessDateTime,
  slugCheckResponseSchema,
  addDays,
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
import { FakePackageCommitments, packageStatusProviders } from './support/package-providers.js';
import { ExpirePackagesUseCase } from '../src/modules/packages/application/expire-packages.use-case.js';
import { PurgePackageTrashUseCase } from '../src/modules/packages/application/package-lifecycle.use-cases.js';
import { CronPackagesController } from '../src/modules/packages/interface/cron-packages.controller.js';
import { InMemorySystemSettings } from './fakes/exchange-rate-fakes.js';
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
  const commitments = new FakePackageCommitments();
  const settings = new InMemorySystemSettings();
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
      controllers: [AdminPackagesController, CronPackagesController],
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
        ...packageStatusProviders(packages, commitments, settings),
        PurgePackageTrashUseCase,
        ExpirePackagesUseCase,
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

    it('HU-CRU-30: sugiere la fecha límite N días antes de la primera salida y propone la última', async () => {
      const { id, zarpe } = await ready('Sugerencia');
      const check = async () =>
        packagePublishCheckSchema.parse(
          (await t.http('AGENTE').get(`${PACKAGES}/${id}/publish-check`).expect(200)).body,
        );
      const byDefault = await check();
      expect(byDefault.suggestedDeadline).toBe(`${addDays(zarpe, -30)}T23:59`);
      expect(byDefault.latestDeadline).toBe(`${zarpe}T23:59`);
      for (const [key, value] of [
        ['packages.default_deadline_days', 5],
        ['packages.default_deadline_time', '18:00'],
      ] as const) {
        settings.store.set(key, { key, value, updatedById: null, updatedAt: new Date() });
      }
      expect((await check()).suggestedDeadline).toBe(`${addDays(zarpe, -5)}T18:00`);
      // Una sugerencia que ya pasó no se ofrece.
      settings.store.set('packages.default_deadline_days', {
        key: 'packages.default_deadline_days',
        value: 60,
        updatedById: null,
        updatedAt: new Date(),
      });
      expect((await check()).suggestedDeadline).toBeNull();
      settings.store.delete('packages.default_deadline_days');
      settings.store.delete('packages.default_deadline_time');
    });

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

    describe('Vigencia: tarea expire-packages (HU-CRU-31) y reactivar (HU-CRU-33)', () => {
      const expire = () => t.app.get(ExpirePackagesUseCase);
      const at = (days: number) => new Date(Date.now() + days * day);
      const publishNow = async (id: string, deadlineDays = 30) => {
        const detail = await read(id);
        const saved = packageDetailSchema.parse(
          (
            await schedule(id, {
              updatedAt: detail.updatedAt,
              saleDeadlineAt: santiago(at(deadlineDays)),
              publishFrom: null,
            }).expect(200)
          ).body,
        );
        await t
          .http('ADMIN')
          .post(`${PACKAGES}/${id}/publish`)
          .send({ updatedAt: saved.updatedAt })
          .expect(200);
      };

      it('exige el token de cron (401) y responde los contadores', async () => {
        const cron = () => t.http().post('/api/v1/internal/cron/expire-packages');
        await cron().expect(401);
        const ok = await cron().set('X-Cron-Token', 'k'.repeat(32)).expect(200);
        expect(ok.body).toEqual({
          published: expect.any(Number),
          notReady: expect.any(Number),
          departuresExpired: expect.any(Number),
          expiredByDeadline: expect.any(Number),
          expiredWithoutDepartures: expect.any(Number),
        });
        expect(t.audit.entries.at(-1)).toMatchObject({
          action: 'cron.expire-packages',
          userId: null,
        });
      });

      it('vence salidas, apaga sin salidas y por fecha límite, con el Sistema como origen; idempotente', async () => {
        const byDeadline = (await ready('Vence por fecha')).id;
        const noDepartures = (await ready('Se queda sin salidas')).id;
        await publishNow(byDeadline, 30);
        await publishNow(noDepartures, 30);
        packages.rows.get(noDepartures)!.departures[0]!.saleClosesAt = at(1);

        // Día 2: la salida de uno cerró su venta → sin salidas activas, aunque la fecha límite sea futura.
        const first = await expire().execute(at(2));
        expect(first.departuresExpired).toBeGreaterThanOrEqual(1);
        expect(packages.rows.get(noDepartures)!.departures[0]!.status).toBe('EXPIRED');
        expect(packages.rows.get(noDepartures)).toMatchObject({
          status: 'EXPIRED',
          expiredReason: 'NO_ACTIVE_DEPARTURES',
        });
        expect(packages.rows.get(byDeadline)!.status).toBe('PUBLISHED');
        expect(packages.statusChanges.at(-1)).toMatchObject({
          packageId: noDepartures,
          from: 'PUBLISHED',
          to: 'EXPIRED',
          triggeredBy: 'SYSTEM',
          userId: null,
          reason: 'Sin salidas activas',
        });

        // Día 31: la fecha límite del otro ya pasó.
        await expire().execute(at(31));
        expect(packages.rows.get(byDeadline)).toMatchObject({
          status: 'EXPIRED',
          expiredReason: 'DEADLINE_REACHED',
        });
        expect(packages.statusChanges.at(-1)).toMatchObject({
          packageId: byDeadline,
          triggeredBy: 'SYSTEM',
          reason: 'Fecha límite cumplida',
        });
        expect(t.revalidator.packages).toContain(packages.rows.get(byDeadline)!.slug);

        // Correrla otra vez no duplica nada.
        const changes = packages.statusChanges.length;
        const again = await expire().execute(at(31));
        expect(again).toMatchObject({
          published: 0,
          expiredByDeadline: 0,
          expiredWithoutDepartures: 0,
        });
        expect(packages.statusChanges).toHaveLength(changes);
        expect((await read(byDeadline)).expiredReason).toBe('DEADLINE_REACHED');
      });

      it('HU-CRU-33: un vencido se reactiva con Publicar; el agente no puede y sin salidas no se puede', async () => {
        const id = (await ready('Para reactivar')).id;
        await publishNow(id, 30);
        await expire().execute(at(31));
        expect(packages.rows.get(id)!.status).toBe('EXPIRED');
        const detail = await read(id);
        expect(detail).toMatchObject({ status: 'INACTIVE', expiredReason: 'DEADLINE_REACHED' });
        await t
          .http('AGENTE')
          .post(`${PACKAGES}/${id}/publish`)
          .send({ updatedAt: detail.updatedAt })
          .expect(403);
        // La fecha límite real sigue siendo futura: el administrador lo reactiva.
        await t
          .http('ADMIN')
          .post(`${PACKAGES}/${id}/publish`)
          .send({ updatedAt: detail.updatedAt })
          .expect(200);
        expect(packages.rows.get(id)).toMatchObject({ status: 'PUBLISHED', expiredReason: null });

        const empty = (await ready('Vencido sin salidas')).id;
        await publishNow(empty, 30);
        packages.rows.get(empty)!.departures[0]!.saleClosesAt = at(1);
        await expire().execute(at(2));
        const expired = await read(empty);
        const blocked = await t
          .http('ADMIN')
          .post(`${PACKAGES}/${empty}/publish`)
          .send({ updatedAt: expired.updatedAt })
          .expect(422);
        expect(blocked.body.message).toContain('Falta 1 cosa');
        const check = packagePublishCheckSchema.parse(
          (await t.http('ADMIN').get(`${PACKAGES}/${empty}/publish-check`).expect(200)).body,
        );
        expect(check.issues.map((issue) => issue.code)).toEqual(['NO_SELLABLE_DEPARTURE']);
      });

      it('HU-CRU-30 · criterio 3: publica el programado completo; el incompleto y el despublicado a mano no', async () => {
        const ok = (await ready('Programado completo')).id;
        const missing = (await ready('Programado incompleto')).id;
        for (const id of [ok, missing]) {
          const detail = await read(id);
          await schedule(id, {
            updatedAt: detail.updatedAt,
            saleDeadlineAt: santiago(at(30)),
            publishFrom: santiago(at(2)),
          }).expect(200);
        }
        packages.rows.get(missing)!.itineraryDays = [];

        const run = await expire().execute(at(3));
        expect(run.published).toBeGreaterThanOrEqual(1);
        expect(packages.rows.get(ok)!.status).toBe('PUBLISHED');
        expect(packages.statusChanges.find((c) => c.packageId === ok)).toMatchObject({
          to: 'PUBLISHED',
          triggeredBy: 'SYSTEM',
          reason: 'Publicación programada',
        });
        expect(packages.rows.get(missing)!.status).toBe('DRAFT');
        expect(t.audit.entries.at(-1)).toMatchObject({
          action: 'cron.expire-packages',
          after: { notReadyTitles: expect.arrayContaining(['Programado incompleto']) },
        });

        // Despublicado a mano: su "Publicar desde" antiguo no lo vuelve a publicar.
        await t
          .http('ADMIN')
          .post(`${PACKAGES}/${ok}/unpublish`)
          .send({ updatedAt: (await read(ok)).updatedAt, reason: 'Revisar tarifas' })
          .expect(200);
        await expire().execute(at(4));
        expect(packages.rows.get(ok)!.status).toBe('DRAFT');
      });
    });
  });

  describe('Despublicar (HU-CRU-27), papelera (HU-CRU-28), purga (HU-CRU-35) e historial (HU-CRU-52)', () => {
    const create = async (title: string): Promise<string> =>
      (
        await t
          .http('AGENTE')
          .post(PACKAGES)
          .send({ ...meraviglia(), title })
          .expect(201)
      ).body.id as string;
    const post = (role: 'ADMIN' | 'AGENTE' | undefined, path: string, body: object = {}) =>
      t.http(role).post(`${PACKAGES}/${path}`).send(body);
    const version = async (id: string) => (await read(id)).updatedAt;

    it('despublicar exige packages.publish y motivo; vuelve a Inactivo y revalida la ficha', async () => {
      const id = await create('Para despublicar');
      Object.assign(packages.rows.get(id)!, {
        status: 'PUBLISHED',
        saleDeadlineAt: new Date(Date.now() + 10 * 86_400_000),
      });
      const updatedAt = await version(id);
      await post(undefined, `${id}/unpublish`, { updatedAt, reason: 'x' }).expect(401);
      await post('AGENTE', `${id}/unpublish`, { updatedAt, reason: 'x' }).expect(403);
      await post('ADMIN', `${id}/unpublish`, { updatedAt, reason: '  ' }).expect(422);
      await post('ADMIN', `${id}/unpublish`, {
        updatedAt: new Date(0).toISOString(),
        reason: 'x',
      }).expect(409);
      const done = await post('ADMIN', `${id}/unpublish`, {
        updatedAt,
        reason: 'Naviera cambió las tarifas',
      }).expect(200);
      expect(done.body.status).toBe('INACTIVE');
      expect(packages.statusChanges.at(-1)).toMatchObject({
        from: 'PUBLISHED',
        to: 'DRAFT',
        reason: 'Naviera cambió las tarifas',
      });
      expect(t.revalidator.packages).toContain(packages.rows.get(id)!.slug);
      // Un Inactivo no se puede despublicar.
      await post('ADMIN', `${id}/unpublish`, { updatedAt: await version(id), reason: 'x' }).expect(
        422,
      );
    });

    it('papelera: confirma con el título, restaura a Inactivo y vaciarla borra definitivamente', async () => {
      const id = await create('Caribe a la papelera');
      const updatedAt = await version(id);
      await post('AGENTE', `${id}/trash`, {
        updatedAt,
        confirmTitle: 'Caribe a la papelera',
      }).expect(403);
      const wrong = await post('ADMIN', `${id}/trash`, {
        updatedAt,
        confirmTitle: 'Caribe',
      }).expect(422);
      expect(wrong.body.message).toMatch(/título exacto/);
      const trashed = await post('ADMIN', `${id}/trash`, {
        updatedAt,
        confirmTitle: ' Caribe a la papelera ',
      }).expect(200);
      expect(trashed.body.status).toBe('TRASHED');
      expect(packages.trashedAt.has(id)).toBe(true);
      const list = await t.http('ADMIN').get(`${PACKAGES}?tab=TRASHED`).expect(200);
      expect(list.body.data.map((row: { id: string }) => row.id)).toContain(id);

      const restored = await post('ADMIN', `${id}/restore`, {
        updatedAt: await version(id),
      }).expect(200);
      expect(restored.body.status).toBe('INACTIVE');
      expect(packages.trashedAt.has(id)).toBe(false);
      await post('ADMIN', `${id}/restore`, { updatedAt: await version(id) }).expect(422);

      const kept = await create('Con reservas');
      for (const target of [id, kept]) {
        await post('ADMIN', `${target}/trash`, {
          updatedAt: await version(target),
          confirmTitle: (await read(target)).title,
        }).expect(200);
      }
      commitments.withCommitments.add(kept);
      await post('AGENTE', 'trash/empty').expect(403);
      const emptied = await post('ADMIN', 'trash/empty').expect(200);
      expect(emptied.body.blocked).toBe(1);
      expect(emptied.body.purged).toBeGreaterThanOrEqual(1);
      expect(packages.rows.has(id)).toBe(false);
      expect(packages.rows.has(kept)).toBe(true);
      expect(t.audit.entries.at(-1)).toMatchObject({
        action: 'package.trash.empty',
        after: { blocked: ['Con reservas'] },
      });
      commitments.withCommitments.delete(kept);
    });

    it('purge-trash: con token, borra solo lo que pasó los días configurados y lo audita', async () => {
      const cron = () => t.http().post('/api/v1/internal/cron/purge-trash');
      await cron().expect(401);
      const old = await create('Viejo en papelera');
      const recent = await create('Reciente en papelera');
      for (const target of [old, recent]) {
        await post('ADMIN', `${target}/trash`, {
          updatedAt: await version(target),
          confirmTitle: (await read(target)).title,
        }).expect(200);
      }
      packages.trashedAt.set(old, new Date(Date.now() - 11 * 86_400_000));
      settings.store.set('packages.trash_retention_days', {
        key: 'packages.trash_retention_days',
        value: 10,
        updatedById: null,
        updatedAt: new Date(),
      });
      const first = await cron().set('X-Cron-Token', 'k'.repeat(32)).expect(200);
      expect(first.body.purged).toBeGreaterThanOrEqual(1);
      expect(packages.rows.has(old)).toBe(false);
      expect(packages.rows.has(recent)).toBe(true);
      expect(t.audit.entries.at(-1)).toMatchObject({
        action: 'cron.purge-trash',
        userId: null,
        after: { retentionDays: 10 },
      });
      const again = await cron().set('X-Cron-Token', 'k'.repeat(32)).expect(200);
      expect(again.body).toEqual({ purged: 0, blocked: 0 });
    });

    it('historial: del más reciente al más antiguo, con quién, motivo y campos que cambiaron', async () => {
      const id = await create('Con historial');
      const detail = await read(id);
      await t
        .http('AGENTE')
        .put(`${PACKAGES}/${id}/general`)
        .send({ ...generalFrom(detail), summary: 'Nuevo resumen' })
        .expect(200);
      await t.http().get(`${PACKAGES}/${id}/history`).expect(401);
      await t.http('AGENTE').get(`${PACKAGES}/no-existe/history`).expect(404);
      const history = await t
        .http('AGENTE')
        .get(`${PACKAGES}/${id}/history?pageSize=10`)
        .expect(200);
      const items = history.body.data.map((item: { action: string; actorName: string | null }) => [
        item.action,
        item.actorName,
      ]);
      expect(items).toEqual([
        ['package.general.update', 'Ana'],
        ['package.create', 'Ana'],
      ]);
      expect(history.body.data[0].changes).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ path: 'summary', after: 'Nuevo resumen' }),
        ]),
      );
      expect(history.body.meta).toMatchObject({ page: 1, pageSize: 10, totalItems: 2 });
    });
  });
});
