import {
  publicPackageFiltersSchema,
  publicPackageListResponseSchema,
  publicPackageResponseSchema,
  toBusinessDate,
} from '@atlas/shared';
import { CatalogLookupService } from '../src/modules/catalogs/application/catalog-lookup.service.js';
import { CatalogUsageRegistry } from '../src/modules/catalogs/application/catalog-usage.registry.js';
import { ConditionTemplatesService } from '../src/modules/catalogs/application/condition-templates.service.js';
import { HighlightCardsService } from '../src/modules/catalogs/application/highlight-cards.service.js';
import { CABIN_CATEGORY_REPOSITORY } from '../src/modules/catalogs/domain/cabin-category.js';
import { CANCELLATION_POLICY_REPOSITORY } from '../src/modules/catalogs/domain/cancellation-policy.js';
import { CONDITION_TEMPLATE_REPOSITORY } from '../src/modules/catalogs/domain/condition-template.js';
import { CRUISE_LINE_REPOSITORY } from '../src/modules/catalogs/domain/cruise-line.js';
import { HIGHLIGHT_CARD_REPOSITORY } from '../src/modules/catalogs/domain/highlight-card.js';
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
import { GetPackageUseCase } from '../src/modules/packages/application/get-package.use-case.js';
import { GetPublicPackageFiltersUseCase } from '../src/modules/packages/application/get-public-package-filters.use-case.js';
import { GetPublicPackageUseCase } from '../src/modules/packages/application/get-public-package.use-case.js';
import { ListPublicPackagesUseCase } from '../src/modules/packages/application/list-public-packages.use-case.js';
import { PublicPackageViews } from '../src/modules/packages/application/public-package-views.js';
import { PACKAGE_REPOSITORY, type PackageRecord } from '../src/modules/packages/domain/package.js';
import { PUBLIC_PACKAGE_REPOSITORY } from '../src/modules/packages/domain/public-package.js';
import { PublicPackagesController } from '../src/modules/packages/interface/public-packages.controller.js';
import {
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
import { InMemoryPackages, InMemoryPublicPackages } from './fakes/package-fakes.js';
import { createAdminTestApp, type AdminTestApp } from './support/admin-test-app.js';

/**
 * Sitio público (D-77): listado, filtros y ficha de los paquetes publicados, sin sesión. Datos de
 * las fichas del cliente: MSC Meraviglia – Caribe y Bahamas y Resilient Lady – Miami.
 */
describe('Paquetes · sitio público (e2e)', () => {
  let t: AdminTestApp;
  const media = new InMemoryMedia();
  const lines = new InMemoryCruiseLines();
  const cabins = new InMemoryCabinCategories();
  const ships = new InMemoryShips(lines, cabins);
  const ports = new InMemoryPorts();
  const regions = new InMemoryRegions();
  const packages = new InMemoryPackages();
  const PACKAGES = '/api/v1/packages';
  /** Fechas siempre futuras: el año siguiente al de la ejecución. */
  const YEAR = new Date().getUTCFullYear() + 1;
  const FAR_FUTURE = new Date(Date.UTC(YEAR + 1, 0, 1));
  const ids = { msc: '', virgin: '', interior: '', balcony: '', meraviglia: '', resilient: '' };
  const slugs = {
    meraviglia: 'msc-meraviglia-caribe-y-bahamas',
    resilient: 'resilient-lady-miami',
    draft: 'borrador-oculto',
    expired: 'fecha-limite-cumplida',
    sailed: 'salidas-zarpadas',
  };

  const departure = (id: string, departureDate: string, priceFromUsd: string | null) => ({
    id,
    departureDate,
    returnDate: departureDate,
    priceFromUsd,
    taxesUsd: null,
    capacity: null,
    status: 'ACTIVE' as const,
    saleClosesAt: null,
  });

  /** Crea el paquete y le pone a mano el estado y los datos que la prueba necesita. */
  const seed = async (
    shipId: string,
    regionId: string,
    portId: string,
    slug: string,
    data: Partial<PackageRecord>,
  ): Promise<string> => {
    const { id } = await packages.create({
      shipId,
      regionId,
      departurePortId: portId,
      title: slug,
      slug,
      durationDays: 8,
      durationNights: 7,
      tipsPrepaidPerNightUsd: null,
      tipsOnboardPerNightUsd: null,
      conditionTemplateId: null,
      conditionsBody: null,
      cancellationPolicyId: null,
      cancellationTiers: [],
      inclusions: [],
      createdById: 'agente-1',
    });
    Object.assign(packages.rows.get(id)!, {
      status: 'PUBLISHED',
      saleDeadlineAt: FAR_FUTURE,
      publishedAt: new Date(),
      ...data,
    });
    return id;
  };

  beforeAll(async () => {
    const logo = await addMedia(media);
    const photos = await Promise.all([1, 2, 3, 4].map(() => addPhoto(media)));
    const photoIds = photos.map((photo) => photo.id);
    const msc = await lines.create({
      name: 'MSC Cruceros',
      logoMediaId: logo.id,
      tipsPrepaidPerNightUsd: null,
      tipsOnboardPerNightUsd: null,
      tipsNotes: null,
    });
    const virgin = await lines.create({
      name: 'Virgin Voyages',
      logoMediaId: logo.id,
      tipsPrepaidPerNightUsd: null,
      tipsOnboardPerNightUsd: null,
      tipsNotes: null,
    });
    const meraviglia = await ships.create(meravigliaInput(msc.id, photoIds));
    const resilient = await ships.create({
      ...meravigliaInput(virgin.id, photoIds),
      name: 'Resilient Lady',
    });
    const cabin = (name: string, order: number) =>
      cabins.create(
        meraviglia.id,
        { name, description: null, sizeMinM2: null, sizeMaxM2: null, mediaId: null },
        order,
      );
    const interior = await cabin('Interior', 0);
    const balcony = await cabin('Balcón', 1);
    const caribe = await regions.create({ name: 'Caribe', slug: 'caribe', sortOrder: 1 });
    const mediterraneo = await regions.create({
      name: 'Mediterráneo',
      slug: 'mediterraneo',
      sortOrder: 0,
    });
    const miami = await ports.create({
      name: 'Miami',
      countryCode: 'US',
      shortDescription: null,
      mapUrl: null,
      mediaIds: [],
    });
    const nassau = await ports.create({
      name: 'Nassau',
      countryCode: 'BS',
      shortDescription: 'Playas de arena blanca en las Bahamas.',
      mapUrl: null,
      mediaIds: [photoIds[1]!],
    });
    const barcelona = await ports.create({
      name: 'Barcelona',
      countryCode: 'ES',
      shortDescription: null,
      mapUrl: null,
      mediaIds: [],
    });
    Object.assign(ids, {
      msc: msc.id,
      virgin: virgin.id,
      interior: interior.id,
      balcony: balcony.id,
    });

    // MSC Meraviglia – Caribe y Bahamas: Interior 457 + 342 = 799 por pasajero.
    ids.meraviglia = await seed(meraviglia.id, caribe.id, miami.id, slugs.meraviglia, {
      badges: ['Cupos confirmados'],
      minPriceUsd: '799.00',
      nextDepartureDate: `${YEAR}-01-10`,
      departures: [
        departure('dep-jan', `${YEAR}-01-10`, null),
        { ...departure('dep-closed', `${YEAR}-03-10`, null), status: 'SOLD_OUT' },
      ],
      fares: [
        {
          id: 'fare-1',
          departureId: 'dep-jan',
          cabinCategoryId: interior.id,
          variantId: null,
          isGuaranteed: true,
          occupancy: 2,
          programPriceUsd: '457.00',
          taxesUsd: '342.00',
          totalPerPersonUsd: '799.00',
          totalCabinUsd: '1598.00',
          previousPriceUsd: '899.00',
        },
        {
          id: 'fare-2',
          departureId: 'dep-closed',
          cabinCategoryId: balcony.id,
          variantId: null,
          isGuaranteed: true,
          occupancy: 2,
          programPriceUsd: '900.00',
          taxesUsd: '342.00',
          totalPerPersonUsd: '1242.00',
          totalCabinUsd: '2484.00',
          previousPriceUsd: null,
        },
      ],
      itineraryDays: [
        {
          dayType: 'PORT',
          portId: miami.id,
          arrivalTime: null,
          departureTime: '17:00',
          note: null,
          imageMediaId: null,
          descriptionOverride: 'Embarque en Miami.',
        },
        {
          dayType: 'PORT',
          portId: nassau.id,
          arrivalTime: '08:00',
          departureTime: '18:00',
          note: null,
          imageMediaId: null,
          descriptionOverride: null,
        },
        {
          dayType: 'AT_SEA',
          portId: null,
          arrivalTime: null,
          departureTime: null,
          note: null,
          imageMediaId: null,
          descriptionOverride: null,
        },
      ],
    });
    packages.redirects.set('meraviglia-antiguo', ids.meraviglia);

    // Resilient Lady – Miami: 3 de sus salidas, desde $949 USD.
    ids.resilient = await seed(resilient.id, caribe.id, miami.id, slugs.resilient, {
      coverMediaId: photoIds[2]!,
      minPriceUsd: '949.00',
      nextDepartureDate: `${YEAR}-02-05`,
      departures: [
        departure('rl-1', `${YEAR}-02-05`, '949.00'),
        departure('rl-2', `${YEAR}-02-19`, '1100.00'),
        departure('rl-3', `${YEAR}-04-02`, '1673.00'),
      ],
    });

    // Mediterráneo: otra región para el filtro.
    await seed(meraviglia.id, mediterraneo.id, barcelona.id, 'mediterraneo-clasico', {
      minPriceUsd: '1200.00',
      nextDepartureDate: `${YEAR}-06-01`,
      departures: [departure('med-1', `${YEAR}-06-01`, '1200.00')],
    });

    // No se ven: Inactivo, fecha límite cumplida y salidas ya zarpadas.
    await seed(meraviglia.id, caribe.id, miami.id, slugs.draft, {
      status: 'DRAFT',
      departures: [departure('d-1', `${YEAR}-01-15`, '500.00')],
    });
    await seed(meraviglia.id, caribe.id, miami.id, slugs.expired, {
      saleDeadlineAt: new Date(Date.now() - 60_000),
      departures: [departure('e-1', `${YEAR}-01-15`, '500.00')],
    });
    await seed(meraviglia.id, caribe.id, miami.id, slugs.sailed, {
      departures: [departure('s-1', `${YEAR - 2}-01-15`, '500.00')],
    });

    t = await createAdminTestApp({
      controllers: [PublicPackagesController],
      providers: [
        ListPublicPackagesUseCase,
        GetPublicPackageFiltersUseCase,
        GetPublicPackageUseCase,
        PublicPackageViews,
        GetPackageUseCase,
        CatalogLookupService,
        DestinationLookupService,
        MediaLookupService,
        HighlightCardsService,
        ConditionTemplatesService,
        CatalogUsageRegistry,
        { provide: HIGHLIGHT_CARD_REPOSITORY, useValue: new InMemoryHighlightCards() },
        { provide: PACKAGE_REPOSITORY, useValue: packages },
        { provide: PUBLIC_PACKAGE_REPOSITORY, useValue: new InMemoryPublicPackages(packages) },
        { provide: MEDIA_REPOSITORY, useValue: media },
        { provide: CRUISE_LINE_REPOSITORY, useValue: lines },
        { provide: SHIP_REPOSITORY, useValue: ships },
        { provide: CABIN_CATEGORY_REPOSITORY, useValue: cabins },
        { provide: PORT_REPOSITORY, useValue: ports },
        { provide: CANCELLATION_POLICY_REPOSITORY, useValue: new InMemoryCancellationPolicies() },
        { provide: INCLUSION_ITEM_REPOSITORY, useValue: new InMemoryInclusionItems() },
        {
          provide: CRUISE_LINE_INCLUSION_REPOSITORY,
          useValue: new InMemoryCruiseLineInclusions(),
        },
        { provide: CONDITION_TEMPLATE_REPOSITORY, useValue: new InMemoryConditionTemplates() },
        { provide: REGION_REPOSITORY, useValue: regions },
        { provide: SPECIAL_EVENT_REPOSITORY, useValue: new InMemorySpecialEvents() },
      ],
    });
  });

  afterAll(() => t.app.close());

  const list = async (query = '') => {
    const response = await t.http().get(`${PACKAGES}${query}`).expect(200);
    return publicPackageListResponseSchema.parse(response.body);
  };

  describe('GET /packages', () => {
    it('sin sesión, solo los que se ven en el sitio, por la salida más próxima', async () => {
      const response = await t.http().get(PACKAGES).expect(200);
      expect(response.headers['cache-control']).toBe('public, max-age=60');
      const { data, meta } = publicPackageListResponseSchema.parse(response.body);
      expect(data.map((card) => card.slug)).toEqual([
        slugs.meraviglia,
        slugs.resilient,
        'mediterraneo-clasico',
      ]);
      expect(meta).toEqual({ page: 1, pageSize: 20, totalItems: 3, totalPages: 1 });
    });

    it('arma la tarjeta con la naviera, la región, la ruta y solo las salidas a la venta', async () => {
      const [meraviglia, resilient] = (await list()).data;
      expect(meraviglia).toMatchObject({
        title: slugs.meraviglia,
        durationDays: 8,
        durationNights: 7,
        badges: ['Cupos confirmados'],
        minPriceUsd: '799.00',
        nextDepartureDate: `${YEAR}-01-10`,
        departureDates: [`${YEAR}-01-10`],
        ship: { name: 'MSC Meraviglia' },
        cruiseLine: { id: ids.msc, name: 'MSC Cruceros' },
        region: { slug: 'caribe', name: 'Caribe' },
        ports: ['Miami', 'Nassau'],
      });
      // Sin portada propia usa la del barco; la imagen pública no expone datos internos.
      expect(meraviglia?.cover).toEqual(
        expect.objectContaining({ url: expect.stringContaining('/media/files/') }),
      );
      expect(Object.keys(meraviglia?.cover ?? {}).sort()).toEqual([
        'altText',
        'height',
        'url',
        'width',
      ]);
      expect(resilient?.departureDates).toHaveLength(3);
    });

    it('filtra por región (slug), naviera y mes, combinables', async () => {
      const slugsOf = async (query: string) => (await list(query)).data.map((card) => card.slug);
      expect(await slugsOf('?region=mediterraneo')).toEqual(['mediterraneo-clasico']);
      expect(await slugsOf(`?cruiseLineId=${ids.virgin}`)).toEqual([slugs.resilient]);
      expect(await slugsOf(`?month=${YEAR}-02`)).toEqual([slugs.resilient]);
      expect(await slugsOf(`?month=${YEAR}-01&region=caribe`)).toEqual([slugs.meraviglia]);
      // La salida agotada de marzo no cuenta.
      expect(await slugsOf(`?month=${YEAR}-03`)).toEqual([]);
      expect(await slugsOf('?region=no-existe')).toEqual([]);
    });

    it('D-86: filtra por tipo de crucero y la tarjeta lo muestra', async () => {
      const resilientShip = [...ships.rows.values()].find((s) => s.name === 'Resilient Lady')!;
      resilientShip.cruiseType = 'RIVER';
      try {
        const river = await list('?cruiseType=RIVER');
        expect(river.data.map((card) => card.slug)).toEqual([slugs.resilient]);
        expect(river.data[0]?.cruiseType).toBe('RIVER');
        const maritime = await list(`?cruiseType=MARITIME&cruiseLineId=${ids.virgin}`);
        expect(maritime.data).toEqual([]);
        const filters = publicPackageFiltersSchema.parse(
          (await t.http().get(`${PACKAGES}/filters`).expect(200)).body,
        );
        expect(filters.cruiseTypes).toEqual([
          { cruiseType: 'MARITIME', packageCount: 2 },
          { cruiseType: 'RIVER', packageCount: 1 },
        ]);
      } finally {
        resilientShip.cruiseType = 'MARITIME';
      }
    });

    it('ordena por precio y pagina', async () => {
      const { data, meta } = await list('?sort=price-asc&pageSize=2&page=1');
      expect(data.map((card) => card.minPriceUsd)).toEqual(['799.00', '949.00']);
      expect(meta).toEqual({ page: 1, pageSize: 2, totalItems: 3, totalPages: 2 });
    });

    it('rechaza filtros mal formados o no declarados (400)', async () => {
      await t.http().get(`${PACKAGES}?month=2027-13`).expect(400);
      await t.http().get(`${PACKAGES}?sort=barato`).expect(400);
      await t.http().get(`${PACKAGES}?cruiseType=LAKE`).expect(400);
      await t.http().get(`${PACKAGES}?status=DRAFT`).expect(400);
    });
  });

  describe('GET /packages/filters', () => {
    it('regiones en su orden, 12 meses y navieras, con contadores reales', async () => {
      const response = await t.http().get(`${PACKAGES}/filters`).expect(200);
      const filters = publicPackageFiltersSchema.parse(response.body);
      expect(filters.regions.map(({ slug, packageCount }) => ({ slug, packageCount }))).toEqual([
        { slug: 'mediterraneo', packageCount: 1 },
        { slug: 'caribe', packageCount: 2 },
      ]);
      expect(filters.regions[1]?.cover).not.toBeNull();

      const today = toBusinessDate(new Date());
      expect(filters.months).toHaveLength(12);
      expect(filters.months[0]?.month).toBe(today.slice(0, 7));
      const count = (month: string) =>
        filters.months.find((row) => row.month === month)?.packageCount;
      // Solo se comprueban los meses que caen dentro de los 12 desde hoy.
      if (filters.months.some((row) => row.month === `${YEAR}-02`)) {
        expect(count(`${YEAR}-02`)).toBe(1);
      }
      if (filters.months.some((row) => row.month === `${YEAR}-03`)) {
        expect(count(`${YEAR}-03`)).toBe(0);
      }

      expect(filters.cruiseLines).toEqual([
        expect.objectContaining({
          name: 'MSC Cruceros',
          packageCount: 2,
          departureCount: 2,
          minPriceUsd: '799.00',
        }),
        expect.objectContaining({
          name: 'Virgin Voyages',
          packageCount: 1,
          departureCount: 3,
          minPriceUsd: '949.00',
        }),
      ]);
      // D-86: sin barcos fluviales a la venta, solo aparece el tipo marítimo.
      expect(filters.cruiseTypes).toEqual([{ cruiseType: 'MARITIME', packageCount: 3 }]);
    });
  });

  describe('GET /packages/:slug', () => {
    it('devuelve la ficha con solo las salidas a la venta y sus tarifas', async () => {
      const response = await t.http().get(`${PACKAGES}/${slugs.meraviglia}`).expect(200);
      const parsed = publicPackageResponseSchema.parse(response.body);
      if (parsed.kind !== 'package') throw new Error('Se esperaba la ficha');
      const detail = parsed.package;
      expect(detail).toMatchObject({
        slug: slugs.meraviglia,
        region: { slug: 'caribe', name: 'Caribe' },
        departurePort: { name: 'Miami', countryCode: 'US' },
        ship: { name: 'MSC Meraviglia', tonnage: 155_873, maxPassengers: 4_100 },
        cruiseLine: { name: 'MSC Cruceros' },
        minPriceUsd: '799.00',
      });
      expect(detail.departures.map((row) => row.id)).toEqual(['dep-jan']);
      expect(detail.fares).toEqual([
        expect.objectContaining({
          departureId: 'dep-jan',
          totalPerPersonUsd: '799.00',
          totalCabinUsd: '1598.00',
          previousPriceUsd: '899.00',
        }),
      ]);
      expect(detail.cabinCategories.map((cabin) => cabin.name)).toEqual(['Interior']);
    });

    it('el día sin texto ni foto propios usa los del puerto', async () => {
      const response = await t.http().get(`${PACKAGES}/${slugs.meraviglia}`).expect(200);
      const parsed = publicPackageResponseSchema.parse(response.body);
      if (parsed.kind !== 'package') throw new Error('Se esperaba la ficha');
      const [miami, nassau, sea] = parsed.package.itineraryDays;
      expect(miami).toMatchObject({ dayNumber: 1, description: 'Embarque en Miami.', image: null });
      expect(nassau).toMatchObject({
        dayNumber: 2,
        port: { name: 'Nassau', countryCode: 'BS' },
        description: 'Playas de arena blanca en las Bahamas.',
      });
      expect(nassau?.image).not.toBeNull();
      expect(sea).toMatchObject({ dayNumber: 3, dayType: 'AT_SEA', port: null, description: null });
    });

    it('un slug antiguo devuelve el actual para la redirección 301', async () => {
      const response = await t.http().get(`${PACKAGES}/meraviglia-antiguo`).expect(200);
      expect(publicPackageResponseSchema.parse(response.body)).toEqual({
        kind: 'redirect',
        slug: slugs.meraviglia,
      });
    });

    it('responde 404 si no existe o no se ve en el sitio', async () => {
      for (const slug of ['no-existe', slugs.draft, slugs.expired, slugs.sailed]) {
        await t.http().get(`${PACKAGES}/${slug}`).expect(404);
      }
    });
  });
});
