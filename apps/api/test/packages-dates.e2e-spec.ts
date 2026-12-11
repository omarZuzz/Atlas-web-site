import { addDays, packageDetailSchema, parseDepartureImport, toBusinessDate } from '@atlas/shared';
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

/** HU-CRU-11, HU-CRU-12 y HU-CRU-13 · Paso 2: salidas y tarifas (MSC Meraviglia y Resilient Lady). */
describe('Paquetes · salidas y tarifas (e2e)', () => {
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
  /** Fechas siempre futuras: el año siguiente al de la ejecución. */
  const YEAR = new Date().getUTCFullYear() + 1;
  const ids = {
    msc: '',
    virgin: '',
    interior: '',
    balcony: '',
    inactiveCabin: '',
    region: '',
    port: '',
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
    const cabin = (name: string, shipId: string, order: number) =>
      cabins.create(
        shipId,
        {
          name,
          description: `${name} de ejemplo`,
          sizeMinM2: '12',
          sizeMaxM2: '15',
          mediaId: null,
        },
        order,
      );
    const interior = await cabin('Interior', meraviglia.id, 0);
    const balcony = await cabin('Balcón', meraviglia.id, 1);
    const old = await cabin('Antigua', meraviglia.id, 2);
    await cabins.setActive(old.id, false);
    await cabin('Sea View', resilient.id, 0);
    const region = await regions.create({ name: 'Caribe', slug: 'caribe', sortOrder: 0 });
    const port = await ports.create({
      name: 'Miami',
      countryCode: 'US',
      shortDescription: null,
      mapUrl: null,
      mediaIds: [photoIds[0]!],
    });
    Object.assign(ids, {
      msc: meraviglia.id,
      virgin: resilient.id,
      interior: interior.id,
      balcony: balcony.id,
      inactiveCabin: old.id,
      region: region.id,
      port: port.id,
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

  type Detail = ReturnType<typeof packageDetailSchema.parse>;
  const read = async (id: string): Promise<Detail> =>
    packageDetailSchema.parse((await t.http('AGENTE').get(`${PACKAGES}/${id}`).expect(200)).body);
  const create = async (shipId: string, title: string, nights: number): Promise<Detail> => {
    const created = await t
      .http('AGENTE')
      .post(PACKAGES)
      .send({
        shipId,
        title,
        regionId: ids.region,
        departurePortId: ids.port,
        durationNights: nights,
      })
      .expect(201);
    return read(created.body.id);
  };
  const departure = (
    departureDate: string,
    nights: number,
    priceFromUsd: string | null = null,
  ) => ({
    id: null,
    departureDate,
    returnDate: addDays(departureDate, nights),
    priceFromUsd,
    taxesUsd: null,
    capacity: null,
    status: 'ACTIVE',
    saleClosesAt: null,
  });
  const keep = (row: Detail['departures'][number]) => ({
    id: row.id,
    departureDate: row.departureDate,
    returnDate: row.returnDate,
    priceFromUsd: row.hasFares ? null : row.priceFromUsd,
    taxesUsd: row.taxesUsd,
    capacity: row.capacity,
    status: row.status,
    saleClosesAt: row.saleClosesAt,
  });
  const fare = (cabinCategoryId: string, programPriceUsd: string, taxesUsd: string) => ({
    cabinCategoryId,
    variantName: null,
    departureId: null,
    isGuaranteed: true,
    occupancy: 2,
    programPriceUsd,
    taxesUsd,
    previousPriceUsd: null,
  });
  const putDepartures = (id: string, body: object) =>
    t.http('AGENTE').put(`${PACKAGES}/${id}/departures`).send(body);
  const putFares = (id: string, body: object) =>
    t.http('AGENTE').put(`${PACKAGES}/${id}/fares`).send(body);

  it('exige sesión (401) y packages.edit (403)', async () => {
    const detail = await create(ids.msc, 'Permisos', 7);
    const body = {
      updatedAt: detail.updatedAt,
      dateMode: 'SINGLE',
      faresByDeparture: false,
      departures: [],
    };
    await t.http().put(`${PACKAGES}/${detail.id}/departures`).send(body).expect(401);
    rolePermissions.assignments.get('AGENTE')?.delete('packages.edit');
    try {
      await putDepartures(detail.id, body).expect(403);
      await putFares(detail.id, { updatedAt: detail.updatedAt, fares: [] }).expect(403);
    } finally {
      rolePermissions.assignments.get('AGENTE')?.add('packages.edit');
    }
  });

  it('MSC Meraviglia: fecha única, Interior 457 + 342 = 799 y 1.598; el paquete queda desde 799', async () => {
    const created = await create(ids.msc, 'MSC Meraviglia – Caribe y Bahamas', 7);
    expect(created.cabinCategories.map((row) => [row.name, row.isActive])).toEqual([
      ['Interior', true],
      ['Balcón', true],
      ['Antigua', false],
    ]);
    const zarpe = `${YEAR}-01-10`;
    const dated = packageDetailSchema.parse(
      (
        await putDepartures(created.id, {
          updatedAt: created.updatedAt,
          dateMode: 'SINGLE',
          faresByDeparture: false,
          departures: [departure(zarpe, 7)],
        }).expect(200)
      ).body,
    );
    expect(dated.departures).toMatchObject([
      { departureDate: zarpe, returnDate: `${YEAR}-01-17`, priceFromUsd: null, hasFares: false },
    ]);

    const priced = packageDetailSchema.parse(
      (
        await putFares(dated.id, {
          updatedAt: dated.updatedAt,
          fares: [fare(ids.interior, '457', '342'), fare(ids.balcony, '689', '342')],
        }).expect(200)
      ).body,
    );
    expect(priced.fares[0]).toMatchObject({
      programPriceUsd: '457',
      taxesUsd: '342',
      totalPerPersonUsd: '799.00',
      totalCabinUsd: '1598.00',
      occupancy: 2,
    });
    expect(priced.minPriceUsd).toBe('799.00');
    expect(priced.nextDepartureDate).toBe(zarpe);
    expect(priced.departures[0]).toMatchObject({ priceFromUsd: '799.00', hasFares: true });
    expect(t.audit.entries.map((entry) => entry.action)).toEqual(
      expect.arrayContaining(['package.departures.update', 'package.fares.update']),
    );
  });

  it('fecha única admite una sola salida; la fecha repetida se rechaza indicando las filas', async () => {
    const detail = await create(ids.msc, 'Validaciones de salidas', 7);
    const base = { updatedAt: detail.updatedAt, faresByDeparture: false };
    const single = await putDepartures(detail.id, {
      ...base,
      dateMode: 'SINGLE',
      departures: [departure(`${YEAR}-02-01`, 7, '900'), departure(`${YEAR}-02-08`, 7, '900')],
    }).expect(422);
    expect(single.body.message).toContain('una sola salida');
    const repeated = await putDepartures(detail.id, {
      ...base,
      dateMode: 'MULTIPLE',
      departures: [
        departure(`${YEAR}-02-01`, 7, '900'),
        departure(`${YEAR}-02-08`, 7, '900'),
        departure(`${YEAR}-02-01`, 7, '950'),
      ],
    }).expect(422);
    expect(repeated.body.message).toContain('filas 1 y 3');
    const past = await putDepartures(detail.id, {
      ...base,
      dateMode: 'SINGLE',
      departures: [departure(`${YEAR - 2}-02-01`, 7, '900')],
    }).expect(422);
    expect(past.body.message).toContain('ya pasó');
    await putDepartures(detail.id, {
      ...base,
      dateMode: 'SINGLE',
      departures: [{ ...departure(`${YEAR}-02-01`, 7, '900'), returnDate: `${YEAR}-01-30` }],
    }).expect(422);
    await putDepartures(detail.id, {
      ...base,
      dateMode: 'SINGLE',
      departures: [{ ...departure(`${YEAR}-02-01`, 7, '900'), status: 'EXPIRED' }],
    }).expect(422);
  });

  it('Resilient Lady: 12 salidas importadas por CSV quedan desde 949; la agotada no cuenta', async () => {
    const created = await create(ids.virgin, 'Resilient Lady – Miami 2027', 4);
    const prices = [
      '$949',
      '$1.019',
      '$1.089',
      '$1.159',
      '$1.229',
      '$1.299',
      '$1.369',
      '$1.439',
      '$1.509',
      '$1.579',
      '$1.629',
      '$1.673',
    ];
    const csv = [
      'Noches;Fecha;Puerto;Precio',
      ...prices.map(
        (price, month) => `4;15/${String(month + 1).padStart(2, '0')}/${YEAR};Miami;${price}`,
      ),
    ].join('\n');
    const rows = parseDepartureImport(csv, {
      today: toBusinessDate(new Date()),
      packageNights: 4,
      packagePort: 'Miami',
    });
    expect(rows).toHaveLength(12);
    expect(rows.flatMap((row) => row.errors)).toEqual([]);
    const saved = packageDetailSchema.parse(
      (
        await putDepartures(created.id, {
          updatedAt: created.updatedAt,
          dateMode: 'MULTIPLE',
          faresByDeparture: false,
          departures: rows.map((row) => departure(row.departureDate!, 4, row.priceFromUsd)),
        }).expect(200)
      ).body,
    );
    expect(saved.departures).toHaveLength(12);
    expect(saved.departures[11]!.priceFromUsd).toBe('1673');
    expect(saved.minPriceUsd).toBe('949.00');
    expect(saved.nextDepartureDate).toBe(`${YEAR}-01-15`);

    // HU-CRU-12 · criterio 5: la salida agotada no cuenta para el precio "desde".
    const soldOut = packageDetailSchema.parse(
      (
        await putDepartures(saved.id, {
          updatedAt: saved.updatedAt,
          dateMode: 'MULTIPLE',
          faresByDeparture: false,
          departures: saved.departures.map((row, index) => ({
            ...keep(row),
            status: index === 0 ? 'SOLD_OUT' : 'ACTIVE',
          })),
        }).expect(200)
      ).body,
    );
    expect(soldOut.minPriceUsd).toBe('1019.00');
    expect(soldOut.nextDepartureDate).toBe(`${YEAR}-02-15`);
  });

  it('cambiar de varias salidas a fecha única deja una sola salida, con sus tarifas', async () => {
    const created = await create(ids.msc, 'Varias a una', 7);
    const multiple = packageDetailSchema.parse(
      (
        await putDepartures(created.id, {
          updatedAt: created.updatedAt,
          dateMode: 'MULTIPLE',
          faresByDeparture: true,
          departures: [departure(`${YEAR}-03-01`, 7), departure(`${YEAR}-03-08`, 7)],
        }).expect(200)
      ).body,
    );
    const [first, second] = multiple.departures;
    const withFares = packageDetailSchema.parse(
      (
        await putFares(multiple.id, {
          updatedAt: multiple.updatedAt,
          fares: [
            { ...fare(ids.interior, '500', '300'), departureId: first!.id },
            { ...fare(ids.interior, '450', '300'), departureId: second!.id },
          ],
        }).expect(200)
      ).body,
    );
    expect(withFares.minPriceUsd).toBe('750.00');

    // El panel confirma y envía solo la primera salida activa.
    const single = packageDetailSchema.parse(
      (
        await putDepartures(withFares.id, {
          updatedAt: withFares.updatedAt,
          dateMode: 'SINGLE',
          faresByDeparture: true,
          departures: [keep(withFares.departures[0]!)],
        }).expect(200)
      ).body,
    );
    expect(single).toMatchObject({ dateMode: 'SINGLE', faresByDeparture: false });
    expect(single.departures).toHaveLength(1);
    expect(single.fares).toHaveLength(1);
    expect(single.fares[0]!.departureId).toBe(first!.id);
    expect(single.minPriceUsd).toBe('800.00');
  });

  it('rechaza precio anterior ≤ programa, tarifas duplicadas, categorías ajenas o inactivas y tarifas sin salida', async () => {
    const created = await create(ids.msc, 'Validaciones de tarifas', 7);
    const dated = packageDetailSchema.parse(
      (
        await putDepartures(created.id, {
          updatedAt: created.updatedAt,
          dateMode: 'MULTIPLE',
          faresByDeparture: false,
          departures: [departure(`${YEAR}-04-01`, 7)],
        }).expect(200)
      ).body,
    );
    const body = (fares: object[]) => ({ updatedAt: dated.updatedAt, fares });
    const previous = await putFares(
      dated.id,
      body([{ ...fare(ids.interior, '457', '342'), previousPriceUsd: '457' }]),
    ).expect(422);
    expect(previous.body.message).toContain('El precio anterior debe ser mayor que el actual');
    const duplicated = await putFares(
      dated.id,
      body([
        { ...fare(ids.interior, '457', '342'), variantName: 'Solo crucero' },
        { ...fare(ids.interior, '500', '342'), variantName: 'solo crucero' },
      ]),
    ).expect(422);
    expect(duplicated.body.message).toContain('filas 1 y 2');
    await putFares(dated.id, body([fare(ids.inactiveCabin, '457', '342')])).expect(422);
    const otherShip = (await read(dated.id)).cabinCategories.length;
    expect(otherShip).toBe(3);
    await putFares(dated.id, body([{ ...fare(ids.interior, '457', '342'), occupancy: 5 }])).expect(
      400,
    );

    // Con variantes en línea: dos tarifas de la misma cabina con distinta variante sí se aceptan.
    const variants = packageDetailSchema.parse(
      (
        await putFares(
          dated.id,
          body([
            { ...fare(ids.interior, '457', '342'), variantName: 'Solo crucero' },
            {
              ...fare(ids.interior, '557', '342'),
              variantName: '+ Bebidas Easy',
              previousPriceUsd: '600',
            },
          ]),
        ).expect(200)
      ).body,
    );
    expect(variants.fareVariants.map((variant) => variant.name)).toEqual([
      'Solo crucero',
      '+ Bebidas Easy',
    ]);

    // Activar "Tarifas por salida" con tarifas para todas las salidas → 422.
    const byDeparture = await putDepartures(variants.id, {
      updatedAt: variants.updatedAt,
      dateMode: 'MULTIPLE',
      faresByDeparture: true,
      departures: variants.departures.map(keep),
    }).expect(422);
    expect(byDeparture.body.message).toContain('2 tarifa(s)');
  });

  it('HU-CRU-26: duplicar copia todo como Inactivo, sin salidas vencidas ni sus tarifas', async () => {
    const created = await create(ids.msc, 'Caribe para duplicar', 7);
    const dated = packageDetailSchema.parse(
      (
        await putDepartures(created.id, {
          updatedAt: created.updatedAt,
          dateMode: 'MULTIPLE',
          faresByDeparture: true,
          departures: [departure(`${YEAR}-05-01`, 7), departure(`${YEAR}-05-08`, 7)],
        }).expect(200)
      ).body,
    );
    const [past, future] = dated.departures;
    await putFares(dated.id, {
      updatedAt: dated.updatedAt,
      fares: [
        { ...fare(ids.interior, '400', '300'), departureId: past!.id },
        { ...fare(ids.interior, '500', '300'), departureId: future!.id },
      ],
    }).expect(200);
    // La primera salida ya zarpó (se simula en el repositorio: la API no acepta fechas pasadas).
    const row = packages.rows.get(created.id)!;
    row.departures = row.departures.map((d) =>
      d.id === past!.id ? { ...d, departureDate: '2020-01-01', returnDate: '2020-01-08' } : d,
    );
    row.saleDeadlineAt = new Date(`${YEAR}-04-30T03:59:00Z`);

    await t.http().post(`${PACKAGES}/${created.id}/duplicate`).expect(401);
    rolePermissions.assignments.get('AGENTE')!.delete('packages.create');
    await t.http('AGENTE').post(`${PACKAGES}/${created.id}/duplicate`).expect(403);
    rolePermissions.assignments.get('AGENTE')!.add('packages.create');
    await t.http('AGENTE').post(`${PACKAGES}/no-existe/duplicate`).expect(404);

    const copied = await t.http('AGENTE').post(`${PACKAGES}/${created.id}/duplicate`).expect(201);
    const copy = await read(copied.body.id);
    expect(copy).toMatchObject({
      title: 'Caribe para duplicar (copia)',
      slug: 'caribe-para-duplicar-copia',
      status: 'INACTIVE',
      saleDeadlineAt: null,
      publishFrom: null,
      minPriceUsd: '800.00',
    });
    expect(copy.departures.map((d) => d.departureDate)).toEqual([`${YEAR}-05-08`]);
    expect(copy.departures[0]!.id).not.toBe(future!.id);
    expect(copy.fares).toHaveLength(1);
    expect(copy.fares[0]).toMatchObject({
      departureId: copy.departures[0]!.id,
      programPriceUsd: '500',
    });
    expect(packages.rows.get(copy.id)!.createdById).toBe('agente-1');
    expect(t.audit.entries.at(-1)).toMatchObject({
      action: 'package.duplicate',
      entityId: copy.id,
      after: { sourceId: created.id },
    });

    // Duplicar otra vez no repite el slug.
    const again = await t.http('AGENTE').post(`${PACKAGES}/${created.id}/duplicate`).expect(201);
    expect((await read(again.body.id)).slug).toBe('caribe-para-duplicar-copia-2');
  });

  it('RNF-CRU-15: dos guardados con el mismo updatedAt → el segundo recibe 409', async () => {
    const detail = await create(ids.msc, 'Concurrencia', 7);
    const body = {
      updatedAt: detail.updatedAt,
      dateMode: 'SINGLE',
      faresByDeparture: false,
      departures: [departure(`${YEAR}-05-01`, 7, '999')],
    };
    await putDepartures(detail.id, body).expect(200);
    const second = await putDepartures(detail.id, body).expect(409);
    expect(second.body.message).toContain('cambió mientras trabajabas');
    await putFares(detail.id, { updatedAt: detail.updatedAt, fares: [] }).expect(409);
  });
});
