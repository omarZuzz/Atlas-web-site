import { BadRequestException, HttpException, Inject, Injectable, Logger } from '@nestjs/common';
import {
  PermissionKey,
  businessDateTimeToInstant,
  hasAnyPermission,
  isCountryCode,
  normalizeForSearch,
  toBusinessDate,
  type CreatePackageRequest,
  type InclusionKind,
  type PackageImportItem,
  type PackageImportMode,
  type PackageImportReport,
  type RoleName,
  type SavePackageDeparturesRequest,
  type SavePackageFaresRequest,
  type SavePackageGeneralRequest,
  type SavePackageInclusionsRequest,
  type SavePackageItineraryRequest,
  type SavePackageTermsRequest,
  type SavePackageTravelRequest,
} from '@atlas/shared';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import {
  AMBIGUOUS_PORT,
  CatalogImportService,
} from '../../catalogs/application/catalog-import.service.js';
import { DestinationLookupService } from '../../destinations/application/destination-lookup.service.js';
import { RolePermissionsService } from '../../roles/application/role-permissions.service.js';
import {
  PACKAGE_REPOSITORY,
  type PackageRecord,
  type PackageRepository,
} from '../domain/package.js';
import {
  IMPORT_REQUEST_VALIDATOR,
  type ImportRequestValidator,
  type ImportStepName,
} from '../domain/package-import.js';
import {
  SPREADSHEET_CODEC,
  SpreadsheetFormatError,
  type SpreadsheetCodec,
} from '../domain/spreadsheet.js';
import { CreatePackageUseCase } from './create-package.use-case.js';
import {
  SavePackageInclusionsUseCase,
  SavePackageTermsUseCase,
} from './package-content.use-cases.js';
import {
  integer,
  parsePackageImport,
  text,
  yesNo,
  type ImportDraft,
} from './package-import-parser.js';
import { PACKAGE_IMPORT_MESSAGES as M } from './package-messages.js';
import { SavePackageScheduleUseCase } from './package-publish.use-cases.js';
import { SavePackageDeparturesUseCase } from './save-package-departures.use-case.js';
import { SavePackageFaresUseCase } from './save-package-fares.use-case.js';
import { SavePackageGeneralUseCase } from './save-package-general.use-case.js';
import { SavePackageItineraryUseCase } from './save-package-itinerary.use-case.js';
import { SavePackageTravelUseCase } from './save-package-travel.use-case.js';

export interface ImportPackagesCommand {
  data: Uint8Array;
  fileName: string;
  mode: PackageImportMode;
  /** Roles de la sesión: los permisos se leen en cada petición (CONTEXTO). */
  roles: readonly RoleName[];
}

type PortTarget = { id: string } | { create: { name: string; countryCode: string } };
type CabinTarget = { id: string } | { create: string };
type ItemTarget = { id: string } | { create: { label: string; kind: InclusionKind } };

/** Lo que el crucero necesita de los catálogos, ya buscado (o por crear). */
interface ImportPlan {
  shipId: string;
  shipName: string;
  regionId: string;
  specialEventId: string | null;
  departurePort: PortTarget;
  /** Alineado con las filas del itinerario; `null` en los días de navegación. */
  dayPorts: (PortTarget | null)[];
  cabins: Map<string, CabinTarget>;
  items: Map<string, ItemTarget>;
}

/** Nombres de lo que se crea en los catálogos, sin repetir. */
class CatalogTally {
  readonly ports = new Set<string>();
  readonly cabinCategories = new Set<string>();
  readonly inclusionItems = new Set<string>();

  plan(plan: ImportPlan): void {
    const ports = [plan.departurePort, ...plan.dayPorts];
    for (const port of ports) {
      if (port && 'create' in port) this.ports.add(portLabel(port.create));
    }
    for (const cabin of plan.cabins.values()) {
      if ('create' in cabin) this.cabinCategories.add(cabinLabel(cabin.create, plan.shipName));
    }
    for (const item of plan.items.values()) {
      if ('create' in item) this.inclusionItems.add(item.create.label);
    }
  }

  report(): PackageImportReport['catalog'] {
    return {
      ports: [...this.ports],
      cabinCategories: [...this.cabinCategories],
      inclusionItems: [...this.inclusionItems],
    };
  }
}

const key = (value: string): string => normalizeForSearch(value).replace(/\s+/g, ' ');
const portLabel = (port: { name: string; countryCode: string }) =>
  `${port.name} (${port.countryCode})`;
const cabinLabel = (name: string, ship: string) => `${name} — ${ship}`;
const split = (value: string | null): string[] =>
  (value ?? '')
    .split(/[,;\n]/)
    .map((part) => part.trim())
    .filter(Boolean);

/** Mensajes de una `HttpException` (los DTO devuelven una lista). */
const messagesOf = (error: unknown): string[] | null => {
  if (!(error instanceof HttpException)) return null;
  const response = error.getResponse();
  if (typeof response === 'string') return [response];
  const message = (response as { message?: unknown }).message;
  if (Array.isArray(message)) return message.map(String);
  return typeof message === 'string' ? [message] : [error.message];
};

/**
 * HU-CRU-54 · Importa cruceros desde la plantilla de Excel (D-87). `preview` revisa sin guardar;
 * `create` crea cada crucero Inactivo con los mismos casos de uso (y reglas) del formulario. Un
 * crucero que ya existe (mismo código = slug) se salta; uno que falla a mitad se descarta entero.
 * La naviera y el barco deben existir; puertos, cabinas e ítems se crean si faltan.
 */
@Injectable()
export class ImportPackagesUseCase {
  private readonly logger = new Logger(ImportPackagesUseCase.name);

  constructor(
    @Inject(SPREADSHEET_CODEC) private readonly codec: SpreadsheetCodec,
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    @Inject(IMPORT_REQUEST_VALIDATOR) private readonly validator: ImportRequestValidator,
    private readonly catalogs: CatalogImportService,
    private readonly destinations: DestinationLookupService,
    private readonly permissions: RolePermissionsService,
    private readonly audit: AuditService,
    private readonly createPackage: CreatePackageUseCase,
    private readonly saveGeneral: SavePackageGeneralUseCase,
    private readonly saveDepartures: SavePackageDeparturesUseCase,
    private readonly saveFares: SavePackageFaresUseCase,
    private readonly saveItinerary: SavePackageItineraryUseCase,
    private readonly saveTravel: SavePackageTravelUseCase,
    private readonly saveInclusions: SavePackageInclusionsUseCase,
    private readonly saveTerms: SavePackageTermsUseCase,
    private readonly saveSchedule: SavePackageScheduleUseCase,
  ) {}

  async execute(
    command: ImportPackagesCommand,
    actor: ActorContext,
    now: Date = new Date(),
  ): Promise<PackageImportReport> {
    let sheets;
    try {
      sheets = this.codec.read(command.data);
    } catch (error) {
      if (error instanceof SpreadsheetFormatError) throw new BadRequestException(error.message);
      throw error;
    }
    const parsed = parsePackageImport(sheets, toBusinessDate(now));
    const canManageCatalogs = hasAnyPermission(
      await this.permissions.permissionsOf(command.roles),
      [PermissionKey.CATALOGS_MANAGE],
    );
    const tally = new CatalogTally();
    const items: PackageImportItem[] = [];

    for (const draft of parsed.drafts) {
      const item: PackageImportItem = {
        code: draft.code,
        title: draft.title || draft.code,
        row: draft.row,
        status: 'error',
        packageId: null,
        messages: [...draft.problems],
      };
      items.push(item);
      if (draft.problems.length > 0) continue;
      if (await this.packages.slugTaken(draft.code)) {
        item.status = 'skipped';
        item.messages = [M.alreadyExists(draft.code)];
        continue;
      }
      const problems: string[] = [];
      const plan = await this.resolve(draft, canManageCatalogs, problems, now);
      if (!plan || problems.length > 0) {
        item.messages = problems;
        continue;
      }
      if (command.mode === 'preview') {
        item.status = 'ready';
        tally.plan(plan);
        continue;
      }
      const result = await this.create(draft, plan, actor, tally);
      item.status = result.packageId ? 'created' : 'error';
      item.packageId = result.packageId;
      item.messages = result.problems;
    }

    const report: PackageImportReport = {
      mode: command.mode,
      fileErrors: parsed.fileProblems,
      items,
      catalog: tally.report(),
    };
    if (command.mode === 'create') {
      await this.audit.record({
        userId: actor.actorId,
        action: 'package.import',
        entity: 'packages',
        entityId: null,
        before: null,
        after: {
          fileName: command.fileName,
          created: items.filter((row) => row.status === 'created').map((row) => row.code),
          skipped: items.filter((row) => row.status === 'skipped').map((row) => row.code),
          failed: items.filter((row) => row.status === 'error').map((row) => row.code),
          catalog: report.catalog,
        },
        ip: actor.ip,
        userAgent: actor.userAgent,
      });
    }
    return report;
  }

  /** Busca en los catálogos lo que nombra el crucero; anota lo que falta en `problems`. */
  private async resolve(
    draft: ImportDraft,
    canManageCatalogs: boolean,
    problems: string[],
    now: Date,
  ): Promise<ImportPlan | null> {
    const cruise = draft.cruise;
    const lineName = text(cruise, 'cruiseLine')!;
    const shipName = text(cruise, 'ship')!;
    const line = await this.catalogs.cruiseLineByName(lineName);
    if (!line) {
      problems.push(M.cruiseLineMissing(lineName));
      return null;
    }
    const ship = await this.catalogs.shipByName(line.id, shipName);
    if (!ship) {
      problems.push(M.shipMissing(shipName, line.name));
      return null;
    }
    if (!ship.isActive) problems.push(M.shipInactive(ship.name));

    const regionName = text(cruise, 'region')!;
    const region = await this.destinations.activeRegionByName(regionName);
    if (!region) problems.push(M.regionMissing(regionName));
    const eventName = text(cruise, 'specialEvent');
    const event = eventName ? await this.destinations.selectableEventByName(eventName, now) : null;
    if (eventName && !event) problems.push(M.eventMissing(eventName));

    const portOf = (name: string, country: string | null) =>
      this.port(name, country, canManageCatalogs, problems);
    const departurePort = await portOf(
      text(cruise, 'departurePort')!,
      text(cruise, 'departurePortCountry'),
    );
    const dayPorts: (PortTarget | null)[] = [];
    for (const day of draft.children.itinerary) {
      const name = text(day, 'port');
      dayPorts.push(
        text(day, 'dayType') === 'PORT' && name
          ? await portOf(name, text(day, 'portCountry'))
          : null,
      );
    }

    const cabins = new Map<string, CabinTarget>();
    const existingCabins = await this.catalogs.cabinCategories(ship.id);
    for (const fare of draft.children.fares) {
      const name = text(fare, 'cabin')!;
      if (cabins.has(key(name))) continue;
      const found = existingCabins.find((cabin) => key(cabin.name) === key(name));
      if (found && !found.isActive) problems.push(M.cabinInactive(found.name, ship.name));
      else if (found) cabins.set(key(name), { id: found.id });
      else if (canManageCatalogs) cabins.set(key(name), { create: name });
      else problems.push(M.cabinNotAllowed(name, ship.name));
    }
    if (!ship.hasActiveCabins && ![...cabins.values()].some((cabin) => 'create' in cabin)) {
      problems.push(M.shipWithoutCabins(ship.name));
    }

    const items = new Map<string, ItemTarget>();
    for (const row of draft.children.inclusions) {
      const label = text(row, 'item')!;
      if (items.has(key(label))) continue;
      const found = await this.catalogs.inclusionItemByLabel(label);
      if (found && !found.isActive) problems.push(M.itemInactive(found.name));
      else if (found) items.set(key(label), { id: found.id });
      else items.set(key(label), { create: { label, kind: text(row, 'kind') as InclusionKind } });
    }

    if (!region || !departurePort) return null;
    return {
      shipId: ship.id,
      shipName: ship.name,
      regionId: region.id,
      specialEventId: event?.id ?? null,
      departurePort,
      dayPorts,
      cabins,
      items,
    };
  }

  private async port(
    name: string,
    country: string | null,
    canManageCatalogs: boolean,
    problems: string[],
  ): Promise<PortTarget | null> {
    const countryCode = country?.trim().toUpperCase() || null;
    if (countryCode && !isCountryCode(countryCode)) {
      problems.push(M.portCountryInvalid(name, countryCode));
      return null;
    }
    const found = await this.catalogs.portByName(name, countryCode);
    if (found === AMBIGUOUS_PORT) {
      problems.push(M.portAmbiguous(name));
      return null;
    }
    if (found) return { id: found.id };
    if (!countryCode) {
      problems.push(M.portMissing(name));
      return null;
    }
    if (!canManageCatalogs) {
      problems.push(M.portNotAllowed(name));
      return null;
    }
    return { create: { name: name.trim(), countryCode } };
  }

  /** Crea lo que falta en los catálogos y el crucero, paso por paso; si un paso falla, lo descarta. */
  private async create(
    draft: ImportDraft,
    plan: ImportPlan,
    actor: ActorContext,
    tally: CatalogTally,
  ): Promise<{ packageId: string | null; problems: string[] }> {
    let packageId: string | null = null;
    let step: ImportStepName | 'catalogs' = 'catalogs';
    try {
      const ports = new Map<PortTarget, string>();
      const portId = async (target: PortTarget): Promise<string> => {
        if ('id' in target) return target.id;
        const cached = ports.get(target);
        if (cached) return cached;
        // Otro crucero del mismo archivo pudo crearlo recién.
        const found = await this.catalogs.portByName(target.create.name, target.create.countryCode);
        const id =
          found && found !== AMBIGUOUS_PORT
            ? found.id
            : await this.catalogs.createPort(target.create.name, target.create.countryCode, actor);
        if (!found) tally.ports.add(portLabel(target.create));
        ports.set(target, id);
        return id;
      };
      const departurePortId = await portId(plan.departurePort);
      const dayPortIds: (string | null)[] = [];
      for (const target of plan.dayPorts) dayPortIds.push(target ? await portId(target) : null);
      const cabinIds = new Map<string, string>();
      for (const [name, target] of plan.cabins) {
        if ('id' in target) {
          cabinIds.set(name, target.id);
          continue;
        }
        cabinIds.set(
          name,
          await this.catalogs.createCabinCategory(plan.shipId, target.create, actor),
        );
        tally.cabinCategories.add(cabinLabel(target.create, plan.shipName));
      }
      const itemIds = new Map<string, string>();
      for (const [label, target] of plan.items) {
        if ('id' in target) {
          itemIds.set(label, target.id);
          continue;
        }
        itemIds.set(
          label,
          await this.catalogs.createInclusionItem(target.create.label, target.create.kind, actor),
        );
        tally.inclusionItems.add(target.create.label);
      }

      step = 'create';
      const cruise = draft.cruise;
      const createBody: CreatePackageRequest = {
        shipId: plan.shipId,
        title: draft.title,
        regionId: plan.regionId,
        departurePortId,
        durationNights: integer(cruise, 'nights')!,
      };
      await this.check('create', createBody);
      packageId = (await this.createPackage.execute(createBody, actor)).id;
      let record = (await this.packages.findById(packageId))!;
      const version = () => record.updatedAt.toISOString();

      step = 'general';
      const general: SavePackageGeneralRequest = {
        updatedAt: version(),
        shipId: plan.shipId,
        title: draft.title,
        slug: draft.code,
        summary: text(cruise, 'summary') ?? '',
        description: text(cruise, 'description') ?? '',
        regionId: plan.regionId,
        departurePortId,
        specialEventId: plan.specialEventId,
        durationDays: record.durationDays,
        durationNights: record.durationNights,
        durationIsManual: false,
        coverMediaId: null,
        pdfMediaId: null,
        pdfUrl: text(cruise, 'pdfUrl'),
        badges: split(text(cruise, 'badges')),
        metaTitle: text(cruise, 'metaTitle'),
        metaDescription: text(cruise, 'metaDescription'),
      };
      await this.check(step, general);
      record = await this.saveGeneral.execute(packageId, general, actor);

      const { departures, fares, itinerary, flights, hotels, transfers, inclusions } =
        draft.children;
      const multiple = departures.length > 1;
      const byDeparture = multiple && yesNo(cruise, 'faresByDeparture') === true;
      if (departures.length > 0) {
        step = 'departures';
        const body: SavePackageDeparturesRequest = {
          updatedAt: version(),
          dateMode: multiple ? 'MULTIPLE' : 'SINGLE',
          faresByDeparture: byDeparture,
          departures: departures.map((row) => {
            const closes = text(row, 'saleClosesAt');
            return {
              id: null,
              departureDate: text(row, 'departureDate')!,
              returnDate: text(row, 'returnDate')!,
              priceFromUsd: text(row, 'priceFrom'),
              taxesUsd: text(row, 'taxes'),
              capacity: integer(row, 'capacity'),
              status: (text(row, 'status') ?? 'ACTIVE') as 'ACTIVE' | 'SOLD_OUT',
              saleClosesAt: closes ? businessDateTimeToInstant(closes).toISOString() : null,
            };
          }),
        };
        await this.check(step, body);
        record = await this.saveDepartures.execute(packageId, body, actor);
      }
      const departureId = (date: string | null): string | null =>
        date ? (record.departures.find((row) => row.departureDate === date)?.id ?? null) : null;

      if (fares.length > 0) {
        step = 'fares';
        const body: SavePackageFaresRequest = {
          updatedAt: version(),
          fares: fares.map((row) => ({
            cabinCategoryId: cabinIds.get(key(text(row, 'cabin')!))!,
            variantName: text(row, 'variant'),
            departureId: byDeparture ? departureId(text(row, 'departureDate')) : null,
            isGuaranteed: yesNo(row, 'guaranteed') ?? false,
            occupancy: Number(text(row, 'occupancy')),
            programPriceUsd: text(row, 'programPrice')!,
            taxesUsd: text(row, 'taxes')!,
            previousPriceUsd: text(row, 'previousPrice'),
          })),
        };
        await this.check(step, body);
        record = await this.saveFares.execute(packageId, body, actor);
      }

      if (itinerary.length > 0) {
        step = 'itinerary';
        const body: SavePackageItineraryRequest = {
          updatedAt: version(),
          days: itinerary.map((row, index) => ({
            dayType: text(row, 'dayType') as 'PORT' | 'AT_SEA',
            portId: dayPortIds[index] ?? null,
            arrivalTime: text(row, 'arrival'),
            departureTime: text(row, 'departure'),
            note: text(row, 'note'),
            imageMediaId: null,
            descriptionOverride: null,
          })),
        };
        await this.check(step, body);
        record = await this.saveItinerary.execute(packageId, body, actor);
      }

      if (flights.length + hotels.length + transfers.length > 0) {
        step = 'travel';
        const body: SavePackageTravelRequest = {
          updatedAt: version(),
          includesFlights: flights.length > 0,
          flights: flights.map((row) => ({
            segmentType: text(row, 'segment') as 'OUTBOUND' | 'RETURN',
            airlineName: text(row, 'airline')!,
            departsAtLocal: text(row, 'departsAt')!,
            arrivalTime: text(row, 'arrivalTime'),
          })),
          hotelStays: hotels.map((row) => ({
            departureId: departureId(text(row, 'departureDate')),
            timing: text(row, 'timing') as 'PRE_CRUISE' | 'POST_CRUISE',
            hotelName: text(row, 'hotel')!,
            city: text(row, 'city'),
            checkInDate: text(row, 'checkIn')!,
            checkOutDate: text(row, 'checkOut')!,
            boardBasis: text(row, 'board'),
          })),
          transfers: transfers.map((row) => text(row, 'transfer')!),
        };
        await this.check(step, body);
        record = await this.saveTravel.execute(packageId, body, actor);
      }

      if (inclusions.length > 0) {
        step = 'inclusions';
        const body: SavePackageInclusionsRequest = {
          updatedAt: version(),
          items: inclusions.map((row) => ({
            inclusionItemId: itemIds.get(key(text(row, 'item')!))!,
            kind: text(row, 'kind') as InclusionKind,
            detail: text(row, 'detail'),
          })),
        };
        await this.check(step, body);
        record = await this.saveInclusions.execute(packageId, body, actor);
      }

      if (this.hasTerms(draft)) {
        step = 'terms';
        const body = this.termsBody(draft, record, version());
        await this.check(step, body);
        record = await this.saveTerms.execute(packageId, body, actor);
      }

      const saleDeadlineAt = text(cruise, 'saleDeadline');
      const publishFrom = text(cruise, 'publishFrom');
      if (saleDeadlineAt || publishFrom) {
        step = 'schedule';
        const body = { updatedAt: version(), saleDeadlineAt, publishFrom };
        await this.check(step, body);
        await this.saveSchedule.execute(packageId, body, actor);
      }
      return { packageId, problems: [] };
    } catch (error) {
      if (packageId) await this.packages.deleteDraft(packageId).catch(() => false);
      const messages = messagesOf(error);
      if (!messages) {
        this.logger.error(
          `Falló la importación del crucero ${draft.code}`,
          error instanceof Error ? error.stack : undefined,
        );
      }
      return {
        packageId: null,
        problems: [
          `${M.steps[step]}: ${(messages ?? [M.unexpected]).join(' ')}`,
          ...(packageId ? [M.discarded] : []),
        ],
      };
    }
  }

  private hasTerms(draft: ImportDraft): boolean {
    const cruise = draft.cruise;
    return (
      draft.children.cancellation.length > 0 ||
      draft.children.extras.length > 0 ||
      ['conditions', 'tipsIncluded', 'tipsPrepaid', 'tipsOnboard'].some(
        (column) => cruise.values[column] !== null && cruise.values[column] !== undefined,
      )
    );
  }

  /** Paso 7: lo que no trae el Excel queda como lo copió la naviera al crear el paquete. */
  private termsBody(
    draft: ImportDraft,
    record: PackageRecord,
    updatedAt: string,
  ): SavePackageTermsRequest {
    const cruise = draft.cruise;
    const { cancellation, extras } = draft.children;
    const variants = new Map(record.fareVariants.map((variant) => [key(variant.name), variant.id]));
    return {
      updatedAt,
      conditionsBody: text(cruise, 'conditions') ?? record.conditionsBody,
      cancellationTiers: (cancellation.length > 0
        ? cancellation.map((row) => ({
            daysBeforeMin: integer(row, 'daysFrom')!,
            daysBeforeMax: integer(row, 'daysTo'),
            penaltyType: text(row, 'penaltyType') as 'PERCENT_OF_TOTAL' | 'FIXED_USD_PER_PASSENGER',
            penaltyValue: text(row, 'penaltyValue')!,
          }))
        : record.cancellationTiers
      ).map(({ daysBeforeMin, daysBeforeMax, penaltyType, penaltyValue }) => ({
        daysBeforeMin,
        daysBeforeMax,
        penaltyType,
        penaltyValue,
      })),
      tipsIncluded: yesNo(cruise, 'tipsIncluded') ?? record.tipsIncluded,
      tipsPrepaidPerNightUsd: text(cruise, 'tipsPrepaid') ?? record.tipsPrepaidPerNightUsd,
      tipsOnboardPerNightUsd: text(cruise, 'tipsOnboard') ?? record.tipsOnboardPerNightUsd,
      extras: extras.map((row) => {
        const variant = text(row, 'variant');
        const variantId = variant ? variants.get(key(variant)) : null;
        if (variant && !variantId) {
          throw new BadRequestException(M.extraVariantMissing(text(row, 'name') ?? '', variant));
        }
        return {
          name: text(row, 'name')!,
          description: text(row, 'description'),
          priceUsd: text(row, 'price'),
          variantId: variantId ?? null,
        };
      }),
    };
  }

  private async check(step: ImportStepName, body: object): Promise<void> {
    const problems = await this.validator.problems(step, body);
    if (problems.length > 0) throw new BadRequestException(problems);
  }
}
