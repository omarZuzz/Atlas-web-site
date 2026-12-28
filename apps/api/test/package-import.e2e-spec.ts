import { PermissionKey, RoleName, packageImportReportSchema } from '@atlas/shared';
import { CatalogImportService } from '../src/modules/catalogs/application/catalog-import.service.js';
import { CatalogLookupService } from '../src/modules/catalogs/application/catalog-lookup.service.js';
import { CatalogUsageRegistry } from '../src/modules/catalogs/application/catalog-usage.registry.js';
import { ConditionTemplatesService } from '../src/modules/catalogs/application/condition-templates.service.js';
import { CreateCabinCategoryUseCase } from '../src/modules/catalogs/application/create-cabin-category.use-case.js';
import { CreatePortUseCase } from '../src/modules/catalogs/application/create-port.use-case.js';
import { HighlightCardsService } from '../src/modules/catalogs/application/highlight-cards.service.js';
import { QuickCreateInclusionItemUseCase } from '../src/modules/catalogs/application/quick-create-inclusion-item.use-case.js';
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
import { CreatePackageUseCase } from '../src/modules/packages/application/create-package.use-case.js';
import { GetPackageImportTemplateUseCase } from '../src/modules/packages/application/get-package-import-template.use-case.js';
import { ImportPackagesUseCase } from '../src/modules/packages/application/import-packages.use-case.js';
import {
  SavePackageInclusionsUseCase,
  SavePackageTermsUseCase,
} from '../src/modules/packages/application/package-content.use-cases.js';
import { SavePackageDeparturesUseCase } from '../src/modules/packages/application/save-package-departures.use-case.js';
import { SavePackageFaresUseCase } from '../src/modules/packages/application/save-package-fares.use-case.js';
import { SavePackageGeneralUseCase } from '../src/modules/packages/application/save-package-general.use-case.js';
import { SavePackageItineraryUseCase } from '../src/modules/packages/application/save-package-itinerary.use-case.js';
import { SavePackageTravelUseCase } from '../src/modules/packages/application/save-package-travel.use-case.js';
import { PACKAGE_REPOSITORY } from '../src/modules/packages/domain/package.js';
import { IMPORT_REQUEST_VALIDATOR } from '../src/modules/packages/domain/package-import.js';
import {
  IMPORT_SHEETS,
  INSTRUCTIONS_SHEET_NAME,
  importSheet,
  type ImportSheetKey,
} from '../src/modules/packages/domain/package-import-template.js';
import { SPREADSHEET_CODEC, type CellValue } from '../src/modules/packages/domain/spreadsheet.js';
import { XlsxSpreadsheetCodec } from '../src/modules/packages/infrastructure/xlsx-spreadsheet.codec.js';
import { AdminPackageImportController } from '../src/modules/packages/interface/admin-package-import.controller.js';
import { ClassValidatorImportRequestValidator } from '../src/modules/packages/interface/class-validator-import-request.validator.js';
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
import { createAdminTestApp, type AdminTestApp } from './support/admin-test-app.js';
import { packageStatusProviders } from './support/package-providers.js';

type Row = Record<string, string | number | null>;

/** HU-CRU-54 · Importar cruceros desde Excel (D-87). */
describe('Paquetes · importar desde Excel (e2e)', () => {
  let t: AdminTestApp;
  const codec = new XlsxSpreadsheetCodec();
  const media = new InMemoryMedia();
  const lines = new InMemoryCruiseLines();
  const cabins = new InMemoryCabinCategories();
  const ships = new InMemoryShips(lines, cabins);
  const ports = new InMemoryPorts();
  const items = new InMemoryInclusionItems();
  const packages = new InMemoryPackages();
  const regions = new InMemoryRegions();
  const rolePermissions = new InMemoryRolePermissions();
  const IMPORT = '/api/v1/admin/packages/import';
  const YEAR = new Date().getUTCFullYear() + 1;

  beforeAll(async () => {
    const logo = await addMedia(media);
    const photos = await Promise.all([1, 2, 3, 4].map(() => addPhoto(media)));
    const msc = await lines.create({
      name: 'MSC Cruceros',
      logoMediaId: logo.id,
      tipsPrepaidPerNightUsd: '16.50',
      tipsOnboardPerNightUsd: null,
      tipsNotes: null,
    });
    const ship = await ships.create(
      meravigliaInput(
        msc.id,
        photos.map((photo) => photo.id),
      ),
    );
    await cabins.create(
      ship.id,
      { name: 'Interior', description: null, sizeMinM2: null, sizeMaxM2: null, mediaId: null },
      0,
    );
    await regions.create({ name: 'Caribe', slug: 'caribe', sortOrder: 0 });
    await ports.create({
      name: 'Miami',
      countryCode: 'US',
      shortDescription: null,
      mapUrl: null,
      mediaIds: [],
    });

    t = await createAdminTestApp({
      controllers: [AdminPackageImportController],
      providers: [
        ImportPackagesUseCase,
        GetPackageImportTemplateUseCase,
        { provide: SPREADSHEET_CODEC, useValue: codec },
        { provide: IMPORT_REQUEST_VALIDATOR, useClass: ClassValidatorImportRequestValidator },
        CatalogImportService,
        CreatePortUseCase,
        CreateCabinCategoryUseCase,
        QuickCreateInclusionItemUseCase,
        CreatePackageUseCase,
        SavePackageGeneralUseCase,
        SavePackageDeparturesUseCase,
        SavePackageFaresUseCase,
        SavePackageItineraryUseCase,
        SavePackageTravelUseCase,
        SavePackageInclusionsUseCase,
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
        { provide: INCLUSION_ITEM_REPOSITORY, useValue: items },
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

  /** Un Excel con la plantilla: cada hoja con su encabezado y las filas por clave de columna. */
  const workbook = (data: Partial<Record<ImportSheetKey, Row[]>>): Buffer =>
    Buffer.from(
      codec.write(
        IMPORT_SHEETS.map((sheet) => ({
          name: sheet.name,
          rows: [
            sheet.columns.map((column) => column.header),
            ...(data[sheet.key] ?? []).map((row) =>
              sheet.columns.map((column): CellValue => row[column.key] ?? null),
            ),
          ],
        })),
      ),
    );

  const cruise = (code: string, extra: Row = {}): Row => ({
    code,
    title: 'Caribe y Bahamas en MSC Meraviglia',
    cruiseLine: 'msc cruceros',
    ship: 'MSC Meraviglia',
    region: 'Caribe',
    departurePort: 'Miami',
    nights: 7,
    summary: 'Siete noches por el Caribe.',
    tipsIncluded: 'No',
    ...extra,
  });

  /** Crucero completo: 2 salidas, tarifas (una cabina nueva), itinerario con un puerto nuevo. */
  const fullCruise = (code: string): Partial<Record<ImportSheetKey, Row[]>> => ({
    cruises: [cruise(code)],
    departures: [
      { code, departureDate: `${YEAR}-01-10`, returnDate: `${YEAR}-01-17` },
      { code, departureDate: `${YEAR}-02-07`, returnDate: `${YEAR}-02-14`, status: 'Agotada' },
    ],
    fares: [
      { code, cabin: 'Interior', occupancy: 2, programPrice: '457', taxes: 342 },
      { code, cabin: 'Suite', occupancy: 2, programPrice: '1.048,50', taxes: '342' },
    ],
    itinerary: [
      { code, day: 1, dayType: 'Puerto', port: 'Miami', departure: '17:00' },
      { code, day: 2, dayType: 'Navegación' },
      { code, day: 3, dayType: 'Puerto', port: 'Cozumel', portCountry: 'MX', arrival: '08:00' },
    ],
    inclusions: [{ code, kind: 'Incluye', item: 'Pensión completa' }],
    cancellation: [
      { code, daysFrom: 0, daysTo: 30, penaltyType: 'Porcentaje del total', penaltyValue: 100 },
      { code, daysFrom: 31, penaltyType: 'USD por pasajero', penaltyValue: '250' },
    ],
  });

  const upload = (file: Buffer, mode: string, role: 'ADMIN' | 'AGENTE' = 'ADMIN') =>
    t.http(role).post(IMPORT).field('mode', mode).attach('file', file, 'cruceros.xlsx');

  const report = (body: unknown) => packageImportReportSchema.parse(body);

  it('descarga la plantilla con las instrucciones y las 10 hojas', async () => {
    await t.http().get(`${IMPORT}/template`).expect(401);
    const res = await t
      .http('AGENTE')
      .get(`${IMPORT}/template`)
      .buffer(true)
      .parse((response, callback) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('end', () => callback(null, Buffer.concat(chunks)));
      })
      .expect(200);
    expect(res.headers['content-type']).toContain('spreadsheetml');
    expect(res.headers['content-disposition']).toContain('plantilla-cruceros-atlas.xlsx');
    const sheets = codec.read(res.body as Buffer);
    expect([...sheets.keys()]).toEqual([
      INSTRUCTIONS_SHEET_NAME,
      ...IMPORT_SHEETS.map((sheet) => sheet.name),
    ]);
    expect(sheets.get('Tarifas')![0]).toEqual(importSheet('fares').columns.map((c) => c.header));
  });

  it('exige sesión (401), packages.create (403) y un Excel válido (400)', async () => {
    const file = workbook({ cruises: [cruise('permisos')] });
    await t.http().post(IMPORT).field('mode', 'preview').attach('file', file, 'a.xlsx').expect(401);

    const agente = rolePermissions.assignments.get(RoleName.AGENTE)!;
    agente.delete(PermissionKey.PACKAGES_CREATE);
    try {
      await upload(file, 'preview', 'AGENTE').expect(403);
    } finally {
      agente.add(PermissionKey.PACKAGES_CREATE);
    }

    const notExcel = await upload(Buffer.from('no soy un excel'), 'preview').expect(400);
    expect(notExcel.body.message).toBe('El archivo no es un Excel (.xlsx) válido.');
    await upload(file, 'borrar').expect(400);
    const noFile = await t.http('ADMIN').post(IMPORT).field('mode', 'preview').expect(400);
    expect(noFile.body.message).toBe('Adjunta el Excel en el campo «file».');
  });

  it('revisa sin guardar: lista lo que crea en los catálogos y los errores por fila', async () => {
    const before = packages.rows.size;
    const data = fullCruise('caribe-revision');
    data.cruises!.push(cruise('sin-barco', { ship: 'Barco Fantasma' }));
    data.cruises!.push(cruise('Código Malo'));
    data.departures!.push({
      code: 'no-existe',
      departureDate: `${YEAR}-03-01`,
      returnDate: `${YEAR}-03-08`,
    });
    const res = report((await upload(workbook(data), 'preview').expect(200)).body);

    expect(res.items.map((item) => [item.code, item.status])).toEqual([
      ['caribe-revision', 'ready'],
      ['sin-barco', 'error'],
      ['código malo', 'error'],
    ]);
    expect(res.items[1]!.messages[0]).toContain(
      'El barco «Barco Fantasma» no existe en MSC Cruceros',
    );
    expect(res.items[2]!.messages[0]).toContain('solo puede tener minúsculas');
    expect(res.fileErrors).toEqual([
      'Hoja "Salidas", fila 4: el código «no-existe» no está en la hoja "Cruceros".',
    ]);
    expect(res.catalog).toEqual({
      ports: ['Cozumel (MX)'],
      cabinCategories: ['Suite — MSC Meraviglia'],
      inclusionItems: ['Pensión completa'],
    });
    expect(packages.rows.size).toBe(before);
    expect(await ports.suggest('Cozumel', 5)).toEqual([]);
  });

  it('crea el crucero Inactivo con todos sus pasos y lo salta si se vuelve a importar', async () => {
    const file = workbook(fullCruise('caribe-msc-meraviglia'));
    const res = report((await upload(file, 'create').expect(200)).body);
    const [item] = res.items;
    expect(item).toMatchObject({ status: 'created', messages: [] });

    const detail = (await packages.findById(item!.packageId!))!;
    expect(detail).toMatchObject({
      slug: 'caribe-msc-meraviglia',
      status: 'DRAFT',
      durationDays: 3,
      durationNights: 2,
      dateMode: 'MULTIPLE',
      faresByDeparture: false,
      tipsPrepaidPerNightUsd: '16.50',
    });
    expect(detail.departures.map((row) => [row.departureDate, row.status])).toEqual([
      [`${YEAR}-01-10`, 'ACTIVE'],
      [`${YEAR}-02-07`, 'SOLD_OUT'],
    ]);
    expect(detail.fares.map((fare) => [fare.programPriceUsd, fare.taxesUsd])).toEqual([
      ['457', '342'],
      ['1048.50', '342'],
    ]);
    expect(detail.itineraryDays.map((day) => day.dayType)).toEqual(['PORT', 'AT_SEA', 'PORT']);
    expect(detail.cancellationTiers).toHaveLength(2);
    expect(res.catalog.ports).toEqual(['Cozumel (MX)']);
    expect(t.audit.entries.some((entry) => entry.action === 'package.import')).toBe(true);

    const again = report((await upload(file, 'create').expect(200)).body);
    expect(again.items[0]).toMatchObject({
      status: 'skipped',
      messages: ['Ya existe un crucero con el código «caribe-msc-meraviglia»: no se modifica.'],
    });
    expect(again.catalog).toEqual({ ports: [], cabinCategories: [], inclusionItems: [] });
  });

  it('descarta el crucero si un paso falla, sin dejarlo a medias', async () => {
    // Más etiquetas que el máximo: solo lo rechaza el paso "Datos generales" al guardar.
    const data = fullCruise('caribe-etiquetas');
    data.cruises = [cruise('caribe-etiquetas', { badges: 'Uno, Dos, Tres, Cuatro, Cinco' })];
    const before = packages.rows.size;
    const res = report((await upload(workbook(data), 'create').expect(200)).body);
    expect(res.items[0]!.status).toBe('error');
    expect(res.items[0]!.messages[0]).toMatch(/^Datos generales: /);
    expect(res.items[0]!.messages[1]).toBe('Se descartó el crucero para no dejarlo a medias.');
    expect(packages.rows.size).toBe(before);
  });

  it('sin catalogs.manage no crea puertos ni cabinas, pero sí ítems de Incluye', async () => {
    const data = fullCruise('caribe-agente');
    data.itinerary![2] = { ...data.itinerary![2]!, port: 'Roatán', portCountry: 'HN' };
    data.fares![1] = { ...data.fares![1]!, cabin: 'Yate Club' };
    const res = report((await upload(workbook(data), 'preview', 'AGENTE').expect(200)).body);
    expect(res.items[0]!.status).toBe('error');
    expect(res.items[0]!.messages).toEqual([
      'El puerto «Roatán» no existe y no tienes permiso para crear puertos.',
      'La cabina «Yate Club» no existe en MSC Meraviglia y no tienes permiso para crear categorías de cabina.',
    ]);

    const simple = fullCruise('caribe-agente');
    simple.itinerary = [];
    simple.fares = simple.fares!.filter((fare) => fare.cabin === 'Interior');
    simple.inclusions = [{ code: 'caribe-agente', kind: 'No incluye', item: 'Excursiones' }];
    const created = report((await upload(workbook(simple), 'create', 'AGENTE').expect(200)).body);
    expect(created.items[0]).toMatchObject({ status: 'created' });
    expect(created.catalog.inclusionItems).toEqual(['Excursiones']);
  });
});
