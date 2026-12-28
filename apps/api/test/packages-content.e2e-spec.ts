import {
  highlightCardSchema,
  highlightCardListResponseSchema,
  packageCruiseLineDefaultsSchema,
  packageDetailSchema,
} from '@atlas/shared';
import {
  CreateHighlightCardUseCase,
  GetHighlightCardUseCase,
  ListHighlightLibraryUseCase,
  UpdateHighlightCardUseCase,
} from '../src/modules/catalogs/application/highlight-cards.use-cases.js';
import { AdminHighlightCardsController } from '../src/modules/catalogs/interface/admin-highlight-cards.controller.js';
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
  addSquare,
  meravigliaInput,
} from './fakes/catalog-fakes.js';
import { InMemoryRegions, InMemorySpecialEvents } from './fakes/destination-fakes.js';
import { InMemoryMedia } from './fakes/media-fakes.js';
import { InMemoryPackages } from './fakes/package-fakes.js';
import { InMemoryRolePermissions } from './fakes/roles-fakes.js';
import { packageStatusProviders } from './support/package-providers.js';
import { createAdminTestApp, type AdminTestApp } from './support/admin-test-app.js';

type Detail = ReturnType<typeof packageDetailSchema.parse>;

/** HU-CRU-19 a HU-CRU-23 · Pasos 5 a 7 por HTTP (ejemplo MSC Meraviglia). */
describe('Paquetes · contenido comercial (e2e)', () => {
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
  const cards = new InMemoryHighlightCards();
  const packages = new InMemoryPackages();
  const rolePermissions = new InMemoryRolePermissions();
  const PACKAGES = '/api/v1/admin/packages';
  const CARDS = '/api/v1/admin/highlight-cards';
  const TEMPLATE = 'Documentos:\n- Pasaporte vigente 6 meses';
  const ids = {
    ship: '',
    region: '',
    port: '',
    drinks: '',
    tips: '',
    wifi: '',
    retired: '',
    square: '',
    small: '',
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
    await policies.create(line.id, {
      name: 'Menos de 15 noches',
      minNights: null,
      maxNights: 14,
      isActive: true,
      tiers: MSC_TIERS.map((tier) => ({ ...tier })),
    });
    const item = (label: string) => items.create({ label, icon: null, suggestedType: 'BOTH' });
    const [drinks, tips, wifi, retired] = await Promise.all([
      item('Bebidas'),
      item('Propinas de naviera'),
      item('Wifi'),
      item('Ítem retirado'),
    ]);
    items.setActive(retired!.id, false);
    await lineInclusions.replace(line.id, [
      { inclusionItemId: tips!.id, kind: 'EXCLUDED', detail: 'USD 16 por persona por noche' },
    ]);
    await templates.saveGeneral(TEMPLATE);
    const region = await regions.create({ name: 'Caribe', slug: 'caribe', sortOrder: 0 });
    const port = await ports.create({
      name: 'Miami',
      countryCode: 'US',
      shortDescription: null,
      mapUrl: null,
      mediaIds: [photos[0]!.id],
    });
    const square = await addSquare(media);
    Object.assign(ids, {
      ship: ship.id,
      region: region.id,
      port: port.id,
      drinks: drinks!.id,
      tips: tips!.id,
      wifi: wifi!.id,
      retired: retired!.id,
      square: square.id,
      small: photos[1]!.id,
    });
    cards.inUse = (id) => packages.highlightUsage(id) > 0;

    t = await createAdminTestApp({
      controllers: [AdminPackagesController, AdminHighlightCardsController],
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
        ListHighlightLibraryUseCase,
        GetHighlightCardUseCase,
        CreateHighlightCardUseCase,
        UpdateHighlightCardUseCase,
        CatalogLookupService,
        ConditionTemplatesService,
        DestinationLookupService,
        MediaLookupService,
        { provide: HIGHLIGHT_CARD_REPOSITORY, useValue: cards },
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
        { provide: SPECIAL_EVENT_REPOSITORY, useValue: new InMemorySpecialEvents() },
        { provide: PLAIN_TEXT_SANITIZER, useClass: SanitizeHtmlPlainTextSanitizer },
        { provide: ROLE_PERMISSION_REPOSITORY, useValue: rolePermissions },
      ],
    });
    t.app.get(CatalogUsageRegistry).register({
      countUsages: (entity, id) =>
        Promise.resolve(entity === 'highlight_card' ? packages.highlightUsage(id) : 0),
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
        departurePortId: ids.port,
        durationNights: 7,
      })
      .expect(201);
    return read(created.body.id);
  };
  const put = (id: string, step: string, body: object) =>
    t.http('AGENTE').put(`${PACKAGES}/${id}/${step}`).send(body);
  const termsFrom = (detail: Detail) => ({
    updatedAt: detail.updatedAt,
    conditionsBody: detail.conditionsBody,
    cancellationTiers: detail.cancellationTiers,
    tipsIncluded: detail.tips.included,
    tipsPrepaidPerNightUsd: detail.tips.prepaidPerNightUsd,
    tipsOnboardPerNightUsd: detail.tips.onboardPerNightUsd,
    extras: detail.extras,
  });
  const newCard = (title: string, isLibrary: boolean) =>
    t
      .http('AGENTE')
      .post(CARDS)
      .send({ mediaId: ids.square, title, description: null, isLibrary })
      .expect(201)
      .then((res) => highlightCardSchema.parse(res.body));

  it('exige sesión (401) y packages.edit (403)', async () => {
    const detail = await create('Permisos');
    const inclusions = { updatedAt: detail.updatedAt, items: [] };
    await t.http().put(`${PACKAGES}/${detail.id}/inclusions`).send(inclusions).expect(401);
    await t.http().get(`${PACKAGES}/${detail.id}/cruise-line-defaults`).expect(401);
    await t.http().get(CARDS).expect(401);
    rolePermissions.assignments.get('AGENTE')?.delete('packages.edit');
    try {
      await put(detail.id, 'inclusions', inclusions).expect(403);
      await put(detail.id, 'highlights', { updatedAt: detail.updatedAt, cardIds: [] }).expect(403);
      await put(detail.id, 'terms', termsFrom(detail)).expect(403);
      await t.http('AGENTE').get(`${PACKAGES}/${detail.id}/cruise-line-defaults`).expect(403);
    } finally {
      rolePermissions.assignments.get('AGENTE')?.add('packages.edit');
    }
  });

  it('HU-CRU-19: guarda las dos columnas en su orden; un ítem no puede estar en las dos', async () => {
    const detail = await create('Incluye y no incluye');
    const send = (rows: object[]) =>
      put(detail.id, 'inclusions', { updatedAt: detail.updatedAt, items: rows });
    await send([
      { inclusionItemId: ids.drinks, kind: 'INCLUDED', detail: null },
      { inclusionItemId: ids.drinks, kind: 'EXCLUDED', detail: null },
    ]).expect(422);
    await send([{ inclusionItemId: ids.retired, kind: 'INCLUDED', detail: null }]).expect(422);
    await send([{ inclusionItemId: 'no-existe', kind: 'INCLUDED', detail: null }]).expect(422);

    const saved = packageDetailSchema.parse(
      (
        await send([
          { inclusionItemId: ids.tips, kind: 'EXCLUDED', detail: 'USD 16 por noche' },
          { inclusionItemId: ids.wifi, kind: 'INCLUDED', detail: null },
          { inclusionItemId: ids.drinks, kind: 'INCLUDED', detail: ' Refrescos y agua ' },
        ]).expect(200)
      ).body,
    );
    expect(saved.inclusions.map((row) => [row.label, row.kind, row.detail])).toEqual([
      ['Wifi', 'INCLUDED', null],
      ['Bebidas', 'INCLUDED', 'Refrescos y agua'],
      ['Propinas de naviera', 'EXCLUDED', 'USD 16 por noche'],
    ]);
    expect(t.audit.entries.at(-1)).toMatchObject({ action: 'package.inclusions.update' });

    // Sin mínimo (D-60): se puede dejar vacío.
    await put(detail.id, 'inclusions', { updatedAt: saved.updatedAt, items: [] }).expect(200);
  });

  it('HU-CRU-19, 22 y 23: entrega lo que se puede recargar de la naviera', async () => {
    const detail = await create('Recargar de la naviera');
    const res = await t
      .http('AGENTE')
      .get(`${PACKAGES}/${detail.id}/cruise-line-defaults`)
      .expect(200);
    const defaults = packageCruiseLineDefaultsSchema.parse(res.body);
    expect(defaults.inclusions).toEqual([
      {
        itemId: ids.tips,
        label: 'Propinas de naviera',
        kind: 'EXCLUDED',
        detail: 'USD 16 por persona por noche',
      },
    ]);
    expect(defaults.cancellationTiers).toHaveLength(6);
    expect(defaults.tips).toEqual({ prepaidPerNightUsd: '16', onboardPerNightUsd: '18' });
  });

  it('HU-CRU-20: tarjetas de la biblioteca y del paquete; más de 10 no se guardan', async () => {
    const detail = await create('Lo mejor del viaje');
    await t
      .http('AGENTE')
      .post(CARDS)
      .send({ mediaId: ids.small, title: 'Muy chica', description: null, isLibrary: false })
      .expect(422);
    const beach = await newCard('Playas paradisíacas', true);
    const own = await newCard('Solo de este paquete', false);
    const library = highlightCardListResponseSchema.parse(
      (await t.http('AGENTE').get(`${CARDS}?search=playas`).expect(200)).body,
    );
    expect(library.data.map((card) => card.title)).toEqual(['Playas paradisíacas']);

    const eleven = await Promise.all(
      Array.from({ length: 11 }, (_, i) => newCard(`Tarjeta ${i + 1}`, false)),
    );
    await put(detail.id, 'highlights', {
      updatedAt: detail.updatedAt,
      cardIds: eleven.map((card) => card.id),
    }).expect(422);
    await put(detail.id, 'highlights', {
      updatedAt: detail.updatedAt,
      cardIds: [beach.id, beach.id],
    }).expect(422);

    const saved = packageDetailSchema.parse(
      (
        await put(detail.id, 'highlights', {
          updatedAt: detail.updatedAt,
          cardIds: [own.id, beach.id],
        }).expect(200)
      ).body,
    );
    expect(saved.highlights.map((card) => [card.title, card.usageCount])).toEqual([
      ['Solo de este paquete', 1],
      ['Playas paradisíacas', 1],
    ]);
    const usage = highlightCardSchema.parse(
      (await t.http('AGENTE').get(`${CARDS}/${beach.id}`).expect(200)).body,
    );
    expect(usage.usageCount).toBe(1);

    // Quitar una tarjeta que no es de la biblioteca la borra; la de la biblioteca queda.
    await put(detail.id, 'highlights', { updatedAt: saved.updatedAt, cardIds: [] }).expect(200);
    expect(cards.rows.has(own.id)).toBe(false);
    expect(cards.rows.has(beach.id)).toBe(true);
    expect(t.audit.entries.some((e) => e.action === 'package.highlights.update')).toBe(true);
  });

  it('HU-CRU-21 y 22: tramos MSC válidos, hueco rechazado y condiciones iguales a la plantilla', async () => {
    const detail = await create('Condiciones y cancelación');
    expect(detail.conditionTemplateBody).toBe(TEMPLATE);
    expect(detail.conditionsBody).toBe(TEMPLATE);
    expect(detail.cancellationTiers).toHaveLength(6);

    const gap = detail.cancellationTiers.filter((tier) => tier.daysBeforeMin !== 22);
    await put(detail.id, 'terms', { ...termsFrom(detail), cancellationTiers: gap }).expect(422);
    await put(detail.id, 'terms', {
      ...termsFrom(detail),
      conditionsBody: '<b>Visado</b> obligatorio',
    })
      .expect(200)
      .then((res) => expect(res.body.conditionsBody).toBe('Visado obligatorio'));

    // "Restaurar plantilla": el panel envía el texto actual de la plantilla.
    const current = await read(detail.id);
    const restored = packageDetailSchema.parse(
      (
        await put(detail.id, 'terms', {
          ...termsFrom(current),
          conditionsBody: current.conditionTemplateBody,
        }).expect(200)
      ).body,
    );
    expect(restored.conditionsBody).toBe(TEMPLATE);
    expect(restored.cancellationTiers).toEqual(MSC_TIERS.map((tier) => ({ ...tier })));
    expect(t.audit.entries.at(-1)).toMatchObject({ action: 'package.terms.update' });
  });

  it('HU-CRU-23: propinas y adicionales; la variante debe ser del paquete; 409 con versión vieja', async () => {
    const detail = await create('Propinas y adicionales');
    const extra = {
      name: 'Paquete de bebidas Easy',
      description: 'Café, refrescos, agua y cerveza.',
      priceUsd: '120',
      variantId: null,
    };
    await put(detail.id, 'terms', {
      ...termsFrom(detail),
      extras: [{ ...extra, variantId: 'otra-variante' }],
    }).expect(422);
    await put(detail.id, 'terms', {
      ...termsFrom(detail),
      extras: [{ ...extra, priceUsd: '-5' }],
    }).expect(400);
    const saved = packageDetailSchema.parse(
      (
        await put(detail.id, 'terms', {
          ...termsFrom(detail),
          tipsIncluded: true,
          extras: [extra],
        }).expect(200)
      ).body,
    );
    expect(saved.tips.included).toBe(true);
    expect(saved.extras).toEqual([extra]);
    // D-58: las propinas incluidas no marcan solas el ítem.
    expect(saved.inclusions.map((row) => [row.label, row.kind])).toEqual([
      ['Propinas de naviera', 'EXCLUDED'],
    ]);
    await put(detail.id, 'terms', termsFrom(detail)).expect(409);
  });
});
