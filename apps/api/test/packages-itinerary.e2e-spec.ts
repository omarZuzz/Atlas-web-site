import { addDays, packageDetailSchema } from '@atlas/shared';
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

type Detail = ReturnType<typeof packageDetailSchema.parse>;

/** HU-CRU-15 a HU-CRU-18 · Itinerario, vuelos, hotel, traslados y ruta (ejemplo MSC Meraviglia). */
describe('Paquetes · itinerario, viaje y ruta (e2e)', () => {
  let t: AdminTestApp;
  const media = new InMemoryMedia();
  const lines = new InMemoryCruiseLines();
  const cabins = new InMemoryCabinCategories();
  const ships = new InMemoryShips(lines, cabins);
  const ports = new InMemoryPorts();
  const packages = new InMemoryPackages();
  const rolePermissions = new InMemoryRolePermissions();
  const PACKAGES = '/api/v1/admin/packages';
  const YEAR = new Date().getUTCFullYear() + 1;
  const ZARPE = `${YEAR}-01-10`;
  const ids = {
    ship: '',
    region: '',
    miami: '',
    oceanCay: '',
    inactivePort: '',
    photo: '',
    pdf: '',
  };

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
    const regions = new InMemoryRegions();
    const region = await regions.create({ name: 'Caribe', slug: 'caribe', sortOrder: 0 });
    const port = (name: string) =>
      ports.create({
        name,
        countryCode: 'US',
        shortDescription: null,
        mapUrl: null,
        mediaIds: [photos[0]!.id],
      });
    const miami = await port('Miami');
    const oceanCay = await port('Ocean Cay');
    const inactive = await port('Cerrado');
    ports.setActive(inactive.id, false);
    const pdf = await addMedia(media, { mimeType: 'application/pdf', sizeBytes: 500_000 });
    Object.assign(ids, {
      ship: ship.id,
      region: region.id,
      miami: miami.id,
      oceanCay: oceanCay.id,
      inactivePort: inactive.id,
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
        { provide: CANCELLATION_POLICY_REPOSITORY, useValue: new InMemoryCancellationPolicies() },
        { provide: INCLUSION_ITEM_REPOSITORY, useValue: new InMemoryInclusionItems() },
        { provide: CRUISE_LINE_INCLUSION_REPOSITORY, useValue: new InMemoryCruiseLineInclusions() },
        { provide: CONDITION_TEMPLATE_REPOSITORY, useValue: new InMemoryConditionTemplates() },
        { provide: REGION_REPOSITORY, useValue: regions },
        { provide: SPECIAL_EVENT_REPOSITORY, useValue: new InMemorySpecialEvents() },
        { provide: PLAIN_TEXT_SANITIZER, useClass: SanitizeHtmlPlainTextSanitizer },
        { provide: ROLE_PERMISSION_REPOSITORY, useValue: rolePermissions },
      ],
    });
  });

  afterAll(() => t.app.close());

  const read = async (id: string): Promise<Detail> =>
    packageDetailSchema.parse((await t.http('AGENTE').get(`${PACKAGES}/${id}`).expect(200)).body);
  const create = async (title: string): Promise<Detail> => {
    const created = await t
      .http('AGENTE')
      .post(PACKAGES)
      .send({
        shipId: ids.ship,
        title,
        regionId: ids.region,
        departurePortId: ids.miami,
        durationNights: 5,
      })
      .expect(201);
    return read(created.body.id);
  };
  const portDay = (portId: string, arrivalTime: string | null, departureTime: string | null) => ({
    dayType: 'PORT',
    portId,
    arrivalTime,
    departureTime,
    note: null,
    imageMediaId: null,
    descriptionOverride: null,
  });
  const seaDay = () => ({
    dayType: 'AT_SEA',
    portId: null,
    arrivalTime: null,
    departureTime: null,
    note: null,
    imageMediaId: null,
    descriptionOverride: null,
  });
  /** Caribe y Bahamas: 8 días, de Miami a Miami. */
  const meravigliaDays = () => [
    portDay(ids.miami, null, '17:00'),
    seaDay(),
    portDay(ids.oceanCay, '08:00', '18:00'),
    seaDay(),
    seaDay(),
    portDay(ids.oceanCay, '07:00', '16:00'),
    seaDay(),
    portDay(ids.miami, '06:00', null),
  ];
  const putItinerary = (id: string, body: object) =>
    t.http('AGENTE').put(`${PACKAGES}/${id}/itinerary`).send(body);
  const putTravel = (id: string, body: object) =>
    t.http('AGENTE').put(`${PACKAGES}/${id}/travel`).send(body);
  const putRoute = (id: string, body: object) =>
    t.http('AGENTE').put(`${PACKAGES}/${id}/route`).send(body);
  const noTravel = (detail: Detail) => ({
    updatedAt: detail.updatedAt,
    includesFlights: false,
    flights: [],
    hotelStays: [],
    transfers: [],
  });

  it('exige sesión (401) y packages.edit (403)', async () => {
    const detail = await create('Permisos');
    const itinerary = { updatedAt: detail.updatedAt, days: [] };
    const route = {
      updatedAt: detail.updatedAt,
      routeMapMediaId: null,
      routeMapMobileMediaId: null,
    };
    await t.http().put(`${PACKAGES}/${detail.id}/itinerary`).send(itinerary).expect(401);
    await t.http().put(`${PACKAGES}/${detail.id}/travel`).send(noTravel(detail)).expect(401);
    await t.http().put(`${PACKAGES}/${detail.id}/route`).send(route).expect(401);
    rolePermissions.assignments.get('AGENTE')?.delete('packages.edit');
    try {
      await putItinerary(detail.id, itinerary).expect(403);
      await putTravel(detail.id, noTravel(detail)).expect(403);
      await putRoute(detail.id, route).expect(403);
    } finally {
      rolePermissions.assignments.get('AGENTE')?.add('packages.edit');
    }
  });

  it('HU-CRU-15: guarda los 8 días en orden y recalcula la duración a 8 días y 7 noches', async () => {
    const detail = await create('MSC Meraviglia – Caribe y Bahamas');
    expect([detail.durationDays, detail.durationNights]).toEqual([6, 5]);
    const res = await putItinerary(detail.id, {
      updatedAt: detail.updatedAt,
      days: meravigliaDays(),
    }).expect(200);
    const saved = packageDetailSchema.parse(res.body);
    expect([saved.durationDays, saved.durationNights]).toEqual([8, 7]);
    expect(saved.itineraryDays.map((day) => [day.dayType, day.port?.name ?? null])).toEqual([
      ['PORT', 'Miami'],
      ['AT_SEA', null],
      ['PORT', 'Ocean Cay'],
      ['AT_SEA', null],
      ['AT_SEA', null],
      ['PORT', 'Ocean Cay'],
      ['AT_SEA', null],
      ['PORT', 'Miami'],
    ]);
    expect(saved.itineraryDays[0]).toMatchObject({ arrivalTime: null, departureTime: '17:00' });
    expect(t.audit.entries.at(-1)).toMatchObject({ action: 'package.itinerary.update' });

    // Reordenar: el orden enviado es el que queda (días 1..N).
    const reordered = meravigliaDays();
    [reordered[2], reordered[5]] = [reordered[5]!, reordered[2]!];
    const again = packageDetailSchema.parse(
      (await putItinerary(detail.id, { updatedAt: saved.updatedAt, days: reordered }).expect(200))
        .body,
    );
    expect(again.itineraryDays[2]).toMatchObject({ arrivalTime: '07:00', departureTime: '16:00' });
  });

  it('HU-CRU-15: respeta la duración manual', async () => {
    const detail = await create('Duración manual');
    const general = await t
      .http('AGENTE')
      .put(`${PACKAGES}/${detail.id}/general`)
      .send({
        updatedAt: detail.updatedAt,
        shipId: detail.ship.id,
        title: detail.title,
        slug: detail.slug,
        summary: detail.summary,
        description: detail.description,
        regionId: detail.region.id,
        departurePortId: detail.departurePort.id,
        specialEventId: null,
        durationDays: 10,
        durationNights: 9,
        durationIsManual: true,
        coverMediaId: null,
        pdfMediaId: null,
        pdfUrl: null,
        badges: [],
        metaTitle: null,
        metaDescription: null,
      })
      .expect(200);
    const manual = packageDetailSchema.parse(general.body);
    const saved = packageDetailSchema.parse(
      (
        await putItinerary(detail.id, {
          updatedAt: manual.updatedAt,
          days: meravigliaDays(),
        }).expect(200)
      ).body,
    );
    expect([saved.durationIsManual, saved.durationDays, saved.durationNights]).toEqual([
      true,
      10,
      9,
    ]);
  });

  it('HU-CRU-15: rechaza días inválidos con 422 y versiones viejas con 409', async () => {
    const detail = await create('Validaciones del itinerario');
    const send = (days: object[]) => putItinerary(detail.id, { updatedAt: detail.updatedAt, days });
    await send([{ ...seaDay(), arrivalTime: '08:00' }]).expect(422);
    await send([{ ...seaDay(), portId: ids.miami }]).expect(422);
    await send([portDay(ids.miami, '08:00', '17:00')]).expect(422);
    await send([portDay(ids.miami, null, '17:00'), portDay(ids.miami, '08:00', '17:00')]).expect(
      422,
    );
    await send([
      portDay(ids.miami, null, '17:00'),
      portDay(ids.oceanCay, '18:00', '08:00'),
      portDay(ids.miami, '06:00', null),
    ]).expect(422);
    await send([portDay(ids.inactivePort, null, '17:00')]).expect(422);
    await send([{ ...portDay(ids.miami, null, '17:00'), imageMediaId: ids.pdf }]).expect(422);
    await send([{ ...seaDay(), arrivalTime: '25:00' }]).expect(400);

    await send([portDay(ids.miami, null, '17:00')]).expect(200);
    await send([portDay(ids.miami, null, '18:00')]).expect(409);
  });

  it('HU-CRU-16 y HU-CRU-17: vuelos solo con "Incluye vuelo", hotel y traslados a mano', async () => {
    const detail = await create('Con vuelo y hotel');
    const dated = packageDetailSchema.parse(
      (
        await t
          .http('AGENTE')
          .put(`${PACKAGES}/${detail.id}/departures`)
          .send({
            updatedAt: detail.updatedAt,
            dateMode: 'SINGLE',
            faresByDeparture: false,
            departures: [
              {
                id: null,
                departureDate: ZARPE,
                returnDate: addDays(ZARPE, 7),
                priceFromUsd: null,
                taxesUsd: null,
                capacity: null,
                status: 'ACTIVE',
                saleClosesAt: null,
              },
            ],
          })
          .expect(200)
      ).body,
    );
    const departureId = dated.departures[0]!.id;
    const flights = [
      {
        segmentType: 'OUTBOUND',
        airlineName: '  LATAM ',
        departsAtLocal: `${addDays(ZARPE, -1)}T23:40`,
        arrivalTime: '06:10',
      },
      {
        segmentType: 'RETURN',
        airlineName: 'LATAM',
        departsAtLocal: `${addDays(ZARPE, 7)}T21:00`,
        arrivalTime: null,
      },
    ];
    const hotel = {
      departureId,
      timing: 'PRE_CRUISE',
      hotelName: 'Hotel de ejemplo',
      city: 'Miami',
      checkInDate: addDays(ZARPE, -1),
      checkOutDate: ZARPE,
      boardBasis: 'Desayuno',
    };
    const body = {
      updatedAt: dated.updatedAt,
      includesFlights: true,
      flights,
      hotelStays: [hotel],
      transfers: ['Aeropuerto → hotel', '  ', 'Hotel → puerto'],
    };

    await putTravel(detail.id, { ...body, flights: [flights[0], flights[0]] }).expect(422);
    await putTravel(detail.id, {
      ...body,
      hotelStays: [{ ...hotel, checkOutDate: hotel.checkInDate }],
    }).expect(422);
    await putTravel(detail.id, {
      ...body,
      hotelStays: [{ ...hotel, departureId: 'otra-salida' }],
    }).expect(422);
    await putTravel(detail.id, { ...body, flights: [{ ...flights[0], airlineName: '' }] }).expect(
      400,
    );

    const saved = packageDetailSchema.parse((await putTravel(detail.id, body).expect(200)).body);
    expect(saved.includesFlights).toBe(true);
    expect(saved.flights).toEqual([{ ...flights[0], airlineName: 'LATAM' }, flights[1]]);
    expect(saved.hotelStays).toEqual([hotel]);
    expect(saved.transfers).toEqual(['Aeropuerto → hotel', 'Hotel → puerto']);
    expect(t.audit.entries.at(-1)).toMatchObject({ action: 'package.travel.update' });

    // Sin "Incluye vuelo" no se guardan tramos.
    const off = packageDetailSchema.parse(
      (
        await putTravel(detail.id, {
          ...body,
          updatedAt: saved.updatedAt,
          includesFlights: false,
        }).expect(200)
      ).body,
    );
    expect([off.includesFlights, off.flights]).toEqual([false, []]);
  });

  it('HU-CRU-18: guarda el mapa de la ruta y rechaza archivos que no son imagen', async () => {
    const detail = await create('Con mapa');
    await putRoute(detail.id, {
      updatedAt: detail.updatedAt,
      routeMapMediaId: ids.pdf,
      routeMapMobileMediaId: null,
    }).expect(422);
    const saved = packageDetailSchema.parse(
      (
        await putRoute(detail.id, {
          updatedAt: detail.updatedAt,
          routeMapMediaId: ids.photo,
          routeMapMobileMediaId: null,
        }).expect(200)
      ).body,
    );
    expect(saved.routeMap).toMatchObject({ id: ids.photo });
    expect(saved.routeMapMobile).toBeNull();
    expect(t.audit.entries.at(-1)).toMatchObject({ action: 'package.route.update' });
  });
});
