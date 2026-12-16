import { Injectable } from '@nestjs/common';
import {
  addDays,
  PACKAGE_EXPIRING_DAYS,
  type DepartureStatus,
  type FlightSegmentType,
  type HotelStayTiming,
  type ItineraryDayType,
  type PackageDateMode,
  type PackageListTab,
  type PackageValidityFilter,
  type PenaltyType,
} from '@atlas/shared';
import { translatePrismaError } from '../../../shared/prisma/prisma-errors.js';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import type {
  PackageToExpire,
  TrashedPackage,
  DuplicatePackageData,
  NewPackageData,
  PackageGeneralData,
  PackageListFilter,
  PackageListPage,
  PackageScheduleData,
  PackageRecord,
  PackageRepository,
} from '../domain/package.js';
import type {
  PackageHighlightsData,
  PackageInclusionsData,
  PackageTermsData,
} from '../domain/package-content.js';
import type { FareData, PackageDeparturesData } from '../domain/package-dates.js';
import type {
  PackageItineraryData,
  PackageRouteData,
  PackageTravelData,
} from '../domain/package-travel.js';
import { computePricing } from '../domain/package-pricing.js';
import type { PackageExpiredReason, PackageStatus } from '../domain/package-status.js';

const include = {
  badges: { select: { label: true }, orderBy: { sortOrder: 'asc' } },
  cancellationTiers: { orderBy: { sortOrder: 'asc' } },
  inclusions: { orderBy: { sortOrder: 'asc' } },
  departures: { orderBy: { departureDate: 'asc' } },
  fareVariants: { orderBy: { sortOrder: 'asc' } },
  fares: { orderBy: { sortOrder: 'asc' } },
  itineraryDays: { orderBy: { dayNumber: 'asc' } },
  flightSegments: { orderBy: { sortOrder: 'asc' } },
  hotelStays: { orderBy: { sortOrder: 'asc' } },
  transfers: { orderBy: { sortOrder: 'asc' } },
  highlights: { select: { highlightCardId: true }, orderBy: { sortOrder: 'asc' } },
  extras: { orderBy: { sortOrder: 'asc' } },
} as const satisfies Prisma.PackageInclude;
type Row = Prisma.PackageGetPayload<{ include: typeof include }>;

const money = (value: Prisma.Decimal | null): string | null => (value ? value.toString() : null);
/** Precios del paso 2 siempre con 2 decimales (`799.00`), como los calcula `computePricing`. */
const usd = (value: Prisma.Decimal): string => value.toFixed(2);
const usdOrNull = (value: Prisma.Decimal | null): string | null => (value ? usd(value) : null);

/** Columnas `DATE`: medianoche UTC ↔ `AAAA-MM-DD`. */
const toDate = (date: string): Date => new Date(`${date}T00:00:00Z`);
const fromDate = (date: Date): string => date.toISOString().slice(0, 10);
/** Columnas `TIME`: `1970-01-01THH:MM:00Z` ↔ `HH:MM`. */
const toTime = (time: string | null): Date | null =>
  time ? new Date(`1970-01-01T${time}:00Z`) : null;
const fromTime = (time: Date | null): string | null =>
  time ? time.toISOString().slice(11, 16) : null;
/** `DATETIME` local sin zona (vuelos, D-56): se guarda tal cual, sin convertir a UTC. */
const toLocalDateTime = (value: string): Date => new Date(`${value}:00Z`);
const fromLocalDateTime = (value: Date): string => value.toISOString().slice(0, 16);

/**
 * Fecha provisoria para mover las salidas antes de reasignar sus fechas (único paquete + fecha). En
 * el pasado lejano, para cumplir el CHECK `return_date >= departure_date`.
 */
const PROVISIONAL_DATE = '1000-01-01';

const toRecord = (row: Row): PackageRecord => ({
  id: row.id,
  status: row.status as PackageStatus,
  expiredReason:
    row.status === 'EXPIRED' ? (row.expiredReason as PackageExpiredReason | null) : null,
  publishedAt: row.publishedAt,
  shipId: row.shipId,
  regionId: row.regionId,
  departurePortId: row.departurePortId,
  specialEventId: row.specialEventId,
  title: row.title,
  slug: row.slug,
  summary: row.summary,
  description: row.description,
  durationDays: row.durationDays,
  durationNights: row.durationNights,
  coverMediaId: row.coverMediaId,
  pdfMediaId: row.pdfMediaId,
  pdfUrl: row.pdfUrl,
  saleDeadlineAt: row.saleDeadlineAt,
  publishFrom: row.publishFrom,
  createdById: row.createdById,
  badges: row.badges.map((badge) => badge.label),
  metaTitle: row.metaTitle,
  metaDescription: row.metaDescription,
  tipsIncluded: row.tipsIncluded,
  tipsPrepaidPerNightUsd: money(row.tipsPrepaidPerNightUsd),
  tipsOnboardPerNightUsd: money(row.tipsOnboardPerNightUsd),
  conditionsBody: row.conditionsBody,
  cancellationTiers: row.cancellationTiers.map((tier) => ({
    daysBeforeMin: tier.daysBeforeMin,
    daysBeforeMax: tier.daysBeforeMax,
    penaltyType: tier.penaltyType as PenaltyType,
    penaltyValue: tier.penaltyValue.toString(),
  })),
  inclusions: row.inclusions.map((row) => ({
    inclusionItemId: row.inclusionItemId,
    kind: row.kind,
    detail: row.detail,
  })),
  fareCount: row.fares.length,
  highlightCardIds: row.highlights.map((card) => card.highlightCardId),
  extras: row.extras.map((extra) => ({
    name: extra.name,
    description: extra.description,
    priceUsd: usdOrNull(extra.priceUsd),
    variantId: extra.variantId,
  })),
  dateMode: row.dateMode as PackageDateMode,
  faresByDeparture: row.faresByDeparture,
  minPriceUsd: usdOrNull(row.minPriceUsd),
  nextDepartureDate: row.nextDepartureDate ? fromDate(row.nextDepartureDate) : null,
  departures: row.departures.map((departure) => ({
    id: departure.id,
    departureDate: fromDate(departure.departureDate),
    returnDate: fromDate(departure.returnDate),
    priceFromUsd: usdOrNull(departure.priceFromUsd),
    taxesUsd: usdOrNull(departure.taxesUsd),
    capacity: departure.capacity,
    status: departure.status as DepartureStatus,
    saleClosesAt: departure.saleClosesAt,
  })),
  fareVariants: row.fareVariants.map((variant) => ({ id: variant.id, name: variant.name })),
  fares: row.fares.map((fare) => ({
    id: fare.id,
    departureId: fare.departureId,
    cabinCategoryId: fare.cabinCategoryId,
    variantId: fare.variantId,
    isGuaranteed: fare.isGuaranteed,
    occupancy: fare.occupancy,
    programPriceUsd: usd(fare.programPriceUsd),
    taxesUsd: usd(fare.taxesUsd),
    totalPerPersonUsd: usdOrNull(fare.totalPerPersonUsd),
    totalCabinUsd: usdOrNull(fare.totalCabinUsd),
    previousPriceUsd: usdOrNull(fare.previousPriceUsd),
  })),
  durationIsManual: row.durationIsManual,
  itineraryDays: row.itineraryDays.map((day) => ({
    dayType: day.dayType as ItineraryDayType,
    portId: day.portId,
    arrivalTime: fromTime(day.arrivalTime),
    departureTime: fromTime(day.departureTime),
    note: day.note,
    imageMediaId: day.imageOverrideMediaId,
    descriptionOverride: day.descriptionOverride,
  })),
  includesFlights: row.includesFlights,
  flights: row.flightSegments.map((segment) => ({
    segmentType: segment.segmentType as FlightSegmentType,
    airlineName: segment.airlineName,
    departsAtLocal: fromLocalDateTime(segment.departsAtLocal),
    arrivalTime: fromTime(segment.arrivalTime),
  })),
  hotelStays: row.hotelStays.map((stay) => ({
    departureId: stay.departureId,
    timing: stay.timing as HotelStayTiming,
    hotelName: stay.hotelName,
    city: stay.city,
    checkInDate: fromDate(stay.checkInDate),
    checkOutDate: fromDate(stay.checkOutDate),
    boardBasis: stay.boardBasis,
  })),
  transfers: row.transfers.map((transfer) => transfer.route),
  routeMapMediaId: row.routeMapMediaId,
  routeMapMobileMediaId: row.routeMapMobileMediaId,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

const generalColumns = (data: PackageGeneralData) => ({
  shipId: data.shipId,
  title: data.title,
  slug: data.slug,
  summary: data.summary,
  description: data.description,
  regionId: data.regionId,
  departurePortId: data.departurePortId,
  specialEventId: data.specialEventId,
  durationDays: data.durationDays,
  durationNights: data.durationNights,
  durationIsManual: data.durationIsManual,
  coverMediaId: data.coverMediaId,
  pdfMediaId: data.pdfMediaId,
  pdfUrl: data.pdfUrl,
  metaTitle: data.metaTitle,
  metaDescription: data.metaDescription,
});

/** HU-CRU-24 · criterio 1 (D-17): Inactivo = todo lo que no es Publicado ni Papelera. */
const TAB_WHERE: Record<PackageListTab, Prisma.PackageWhereInput> = {
  ALL: { status: { not: 'TRASHED' } },
  PUBLISHED: { status: 'PUBLISHED' },
  INACTIVE: { status: { notIn: ['PUBLISHED', 'TRASHED'] } },
  TRASHED: { status: 'TRASHED' },
};

/** Filtros del criterio 2, sin la pestaña (los contadores los usan tal cual). */
const listWhere = (filter: PackageListFilter): Prisma.PackageWhereInput => {
  const soon = new Date(filter.now.getTime() + PACKAGE_EXPIRING_DAYS * 86_400_000);
  const validity: Record<PackageValidityFilter, Prisma.PackageWhereInput> = {
    CURRENT: { status: { not: 'EXPIRED' }, saleDeadlineAt: { gt: filter.now } },
    EXPIRING: { status: { not: 'EXPIRED' }, saleDeadlineAt: { gt: filter.now, lte: soon } },
    EXPIRED: { OR: [{ status: 'EXPIRED' }, { saleDeadlineAt: { lte: filter.now } }] },
  };
  return {
    AND: [
      filter.search ? { title: { contains: filter.search } } : {},
      filter.shipIds ? { shipId: { in: filter.shipIds } } : {},
      filter.regionId ? { regionId: filter.regionId } : {},
      filter.specialEventId ? { specialEventId: filter.specialEventId } : {},
      filter.validity ? validity[filter.validity] : {},
      filter.createdFrom || filter.createdTo
        ? { createdAt: { gte: filter.createdFrom, lte: filter.createdTo } }
        : {},
    ],
  };
};

@Injectable()
export class PrismaPackageRepository implements PackageRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(filter: PackageListFilter): Promise<PackageListPage> {
    const base = listWhere(filter);
    const where: Prisma.PackageWhereInput = { AND: [base, TAB_WHERE[filter.tab]] };
    const [rows, totalItems, groups] = await this.prisma.$transaction([
      this.prisma.package.findMany({
        where,
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize,
        select: {
          id: true,
          title: true,
          slug: true,
          shipId: true,
          status: true,
          minPriceUsd: true,
          nextDepartureDate: true,
          saleDeadlineAt: true,
          createdById: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      this.prisma.package.count({ where }),
      this.prisma.package.groupBy({
        by: ['status'],
        where: base,
        orderBy: { status: 'asc' },
        _count: { _all: true },
      }),
    ]);
    const byStatus = new Map(
      groups.map((group) => [
        group.status,
        typeof group._count === 'object' ? (group._count._all ?? 0) : 0,
      ]),
    );
    const sum = (statuses: readonly string[]) =>
      statuses.reduce((total, status) => total + (byStatus.get(status as PackageStatus) ?? 0), 0);
    const all = [...byStatus.keys()].filter((status) => status !== 'TRASHED');
    return {
      totalItems,
      counts: {
        ALL: sum(all),
        PUBLISHED: sum(['PUBLISHED']),
        INACTIVE: sum(all.filter((status) => status !== 'PUBLISHED')),
        TRASHED: sum(['TRASHED']),
      },
      items: rows.map((row) => ({
        ...row,
        status: row.status as PackageStatus,
        minPriceUsd: row.minPriceUsd?.toFixed(2) ?? null,
      })),
    };
  }

  async findById(id: string): Promise<PackageRecord | null> {
    const row = await this.prisma.package.findUnique({ where: { id }, include });
    return row ? toRecord(row) : null;
  }

  async slugTaken(slug: string, excludeId?: string): Promise<boolean> {
    const [packages, redirects] = await Promise.all([
      this.prisma.package.count({
        where: { slug, ...(excludeId ? { id: { not: excludeId } } : {}) },
      }),
      this.prisma.packageSlugRedirect.count({
        where: { oldSlug: slug, ...(excludeId ? { packageId: { not: excludeId } } : {}) },
      }),
    ]);
    return packages + redirects > 0;
  }

  async create(data: NewPackageData): Promise<{ id: string }> {
    try {
      return await this.prisma.package.create({
        data: {
          shipId: data.shipId,
          regionId: data.regionId,
          departurePortId: data.departurePortId,
          title: data.title,
          slug: data.slug,
          summary: '',
          description: '',
          durationDays: data.durationDays,
          durationNights: data.durationNights,
          tipsPrepaidPerNightUsd: data.tipsPrepaidPerNightUsd,
          tipsOnboardPerNightUsd: data.tipsOnboardPerNightUsd,
          conditionTemplateId: data.conditionTemplateId,
          conditionsBody: data.conditionsBody,
          cancellationPolicyId: data.cancellationPolicyId,
          createdById: data.createdById,
          updatedById: data.createdById,
          cancellationTiers: {
            create: data.cancellationTiers.map((tier, sortOrder) => ({ ...tier, sortOrder })),
          },
          inclusions: {
            create: data.inclusions.map((row, sortOrder) => ({ ...row, sortOrder })),
          },
        },
        select: { id: true },
      });
    } catch (error) {
      return translatePrismaError(error);
    }
  }

  async duplicate(sourceId: string, data: DuplicatePackageData): Promise<{ id: string }> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const source = await tx.package.findUniqueOrThrow({ where: { id: sourceId }, include });
        const copy = await tx.package.create({
          data: {
            shipId: source.shipId,
            regionId: source.regionId,
            departurePortId: source.departurePortId,
            specialEventId: source.specialEventId,
            title: data.title,
            slug: data.slug,
            summary: source.summary,
            description: source.description,
            durationDays: source.durationDays,
            durationNights: source.durationNights,
            durationIsManual: source.durationIsManual,
            coverMediaId: source.coverMediaId,
            pdfMediaId: source.pdfMediaId,
            pdfUrl: source.pdfUrl,
            routeMapMediaId: source.routeMapMediaId,
            routeMapMobileMediaId: source.routeMapMobileMediaId,
            metaTitle: source.metaTitle,
            metaDescription: source.metaDescription,
            dateMode: source.dateMode,
            faresByDeparture: source.faresByDeparture,
            includesFlights: source.includesFlights,
            tipsIncluded: source.tipsIncluded,
            tipsPrepaidPerNightUsd: source.tipsPrepaidPerNightUsd,
            tipsOnboardPerNightUsd: source.tipsOnboardPerNightUsd,
            conditionTemplateId: source.conditionTemplateId,
            conditionsBody: source.conditionsBody,
            cancellationPolicyId: source.cancellationPolicyId,
            createdById: data.createdById,
            updatedById: data.createdById,
            badges: {
              create: source.badges.map((badge, sortOrder) => ({ label: badge.label, sortOrder })),
            },
            cancellationTiers: {
              create: source.cancellationTiers.map((tier) => ({
                daysBeforeMin: tier.daysBeforeMin,
                daysBeforeMax: tier.daysBeforeMax,
                penaltyType: tier.penaltyType,
                penaltyValue: tier.penaltyValue,
                sortOrder: tier.sortOrder,
              })),
            },
            inclusions: {
              create: source.inclusions.map((row) => ({
                inclusionItemId: row.inclusionItemId,
                kind: row.kind,
                detail: row.detail,
                sortOrder: row.sortOrder,
              })),
            },
            itineraryDays: {
              create: source.itineraryDays.map((day) => ({
                dayNumber: day.dayNumber,
                dayType: day.dayType,
                portId: day.portId,
                arrivalTime: day.arrivalTime,
                departureTime: day.departureTime,
                note: day.note,
                imageOverrideMediaId: day.imageOverrideMediaId,
                descriptionOverride: day.descriptionOverride,
              })),
            },
            flightSegments: {
              create: source.flightSegments.map((segment) => ({
                airlineName: segment.airlineName,
                departsAtLocal: segment.departsAtLocal,
                arrivalTime: segment.arrivalTime,
                segmentType: segment.segmentType,
                sortOrder: segment.sortOrder,
              })),
            },
            transfers: {
              create: source.transfers.map((transfer) => ({
                route: transfer.route,
                sortOrder: transfer.sortOrder,
              })),
            },
            highlights: {
              create: source.highlights.map((card, sortOrder) => ({
                highlightCardId: card.highlightCardId,
                sortOrder,
              })),
            },
          },
          select: { id: true },
        });

        // Los hijos que apuntan a salidas o variantes necesitan los ids nuevos.
        const variantIds = new Map<string, string>();
        for (const variant of source.fareVariants) {
          const created = await tx.packageFareVariant.create({
            data: { packageId: copy.id, name: variant.name, sortOrder: variant.sortOrder },
            select: { id: true },
          });
          variantIds.set(variant.id, created.id);
        }
        const departureIds = new Map<string, string>();
        const today = toDate(data.today);
        for (const departure of source.departures) {
          if (departure.status === 'EXPIRED' || departure.departureDate < today) continue;
          const created = await tx.packageDeparture.create({
            data: {
              packageId: copy.id,
              departureDate: departure.departureDate,
              returnDate: departure.returnDate,
              priceFromUsd: departure.priceFromUsd,
              taxesUsd: departure.taxesUsd,
              capacity: departure.capacity,
              status: departure.status,
              saleClosesAt: departure.saleClosesAt,
              sortOrder: departure.sortOrder,
            },
            select: { id: true },
          });
          departureIds.set(departure.id, created.id);
        }
        /** `null` = para todas las salidas; `undefined` = su salida no se copió. */
        const departureOf = (id: string | null): string | null | undefined =>
          id === null ? null : departureIds.get(id);
        const variantOf = (id: string | null): string | null =>
          id === null ? null : (variantIds.get(id) ?? null);

        const fares = source.fares.flatMap((fare) => {
          const departureId = departureOf(fare.departureId);
          if (departureId === undefined) return [];
          return [
            {
              packageId: copy.id,
              departureId,
              cabinCategoryId: fare.cabinCategoryId,
              variantId: variantOf(fare.variantId),
              isGuaranteed: fare.isGuaranteed,
              occupancy: fare.occupancy,
              programPriceUsd: fare.programPriceUsd,
              taxesUsd: fare.taxesUsd,
              previousPriceUsd: fare.previousPriceUsd,
              sortOrder: fare.sortOrder,
            },
          ];
        });
        if (fares.length > 0) await tx.packageFare.createMany({ data: fares });

        const stays = source.hotelStays.flatMap((stay) => {
          const departureId = departureOf(stay.departureId);
          if (departureId === undefined) return [];
          return [
            {
              packageId: copy.id,
              departureId,
              hotelName: stay.hotelName,
              city: stay.city,
              timing: stay.timing,
              checkInDate: stay.checkInDate,
              checkOutDate: stay.checkOutDate,
              boardBasis: stay.boardBasis,
              sortOrder: stay.sortOrder,
            },
          ];
        });
        if (stays.length > 0) await tx.packageHotelStay.createMany({ data: stays });

        if (source.extras.length > 0) {
          await tx.packageExtra.createMany({
            data: source.extras.map((extra) => ({
              packageId: copy.id,
              variantId: variantOf(extra.variantId),
              name: extra.name,
              description: extra.description,
              priceUsd: extra.priceUsd,
              sortOrder: extra.sortOrder,
            })),
          });
        }

        await this.applyPricing(tx, copy.id, data.today);
        return copy;
      });
    } catch (error) {
      return translatePrismaError(error);
    }
  }

  async findTrashed(cutoff: Date | null): Promise<TrashedPackage[]> {
    const rows = await this.prisma.package.findMany({
      where: { status: 'TRASHED', ...(cutoff ? { trashedAt: { lte: cutoff } } : {}) },
      orderBy: [{ trashedAt: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        title: true,
        slug: true,
        trashedAt: true,
        highlights: { select: { highlightCardId: true } },
      },
    });
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      slug: row.slug,
      trashedAt: row.trashedAt,
      highlightCardIds: row.highlights.map((card) => card.highlightCardId),
    }));
  }

  async findDueForPublishing(now: Date): Promise<string[]> {
    const rows = await this.prisma.package.findMany({
      where: { status: 'DRAFT', publishFrom: { lte: now } },
      select: { id: true, publishFrom: true, publishedAt: true },
      orderBy: { publishFrom: 'asc' },
    });
    return rows
      .filter((row) => !row.publishedAt || (row.publishFrom && row.publishedAt < row.publishFrom))
      .map((row) => row.id);
  }

  async expireDepartures(now: Date, today: string): Promise<string[]> {
    const where: Prisma.PackageDepartureWhereInput = {
      status: 'ACTIVE',
      OR: [{ departureDate: { lt: toDate(today) } }, { saleClosesAt: { lte: now } }],
    };
    return this.prisma.$transaction(async (tx) => {
      const due = await tx.packageDeparture.findMany({ where, select: { packageId: true } });
      if (due.length === 0) return [];
      await tx.packageDeparture.updateMany({ where, data: { status: 'EXPIRED', expiredAt: now } });
      return [...new Set(due.map((row) => row.packageId))];
    });
  }

  async findPublishedToExpire(now: Date, today: string): Promise<PackageToExpire[]> {
    const [deadline, noDepartures] = await Promise.all([
      this.prisma.package.findMany({
        where: { status: 'PUBLISHED', saleDeadlineAt: { lte: now } },
        select: { id: true },
      }),
      this.prisma.package.findMany({
        where: {
          status: 'PUBLISHED',
          OR: [{ saleDeadlineAt: null }, { saleDeadlineAt: { gt: now } }],
          departures: {
            none: {
              status: 'ACTIVE',
              departureDate: { gte: toDate(today) },
              OR: [{ saleClosesAt: null }, { saleClosesAt: { gt: now } }],
            },
          },
        },
        select: { id: true },
      }),
    ]);
    return [
      ...deadline.map((row) => ({ id: row.id, reason: 'DEADLINE_REACHED' as const })),
      ...noDepartures.map((row) => ({ id: row.id, reason: 'NO_ACTIVE_DEPARTURES' as const })),
    ];
  }

  async deleteTrashed(id: string): Promise<boolean> {
    try {
      const { count } = await this.prisma.package.deleteMany({ where: { id, status: 'TRASHED' } });
      return count > 0;
    } catch (error) {
      return translatePrismaError(error);
    }
  }

  async deleteDraft(id: string): Promise<boolean> {
    try {
      const { count } = await this.prisma.package.deleteMany({ where: { id, status: 'DRAFT' } });
      return count > 0;
    } catch (error) {
      return translatePrismaError(error);
    }
  }

  async saveGeneral(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageGeneralData,
    updatedById: string,
    redirectFromSlug: string | null = null,
  ): Promise<boolean> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const { count } = await tx.package.updateMany({
          where: { id, updatedAt: expectedUpdatedAt },
          data: { ...generalColumns(data), updatedById },
        });
        if (count === 0) return false;
        // Volver a un slug anterior quita su redirección; el slug que se deja la recibe.
        await tx.packageSlugRedirect.deleteMany({ where: { packageId: id, oldSlug: data.slug } });
        if (redirectFromSlug && redirectFromSlug !== data.slug) {
          await tx.packageSlugRedirect.create({
            data: { packageId: id, oldSlug: redirectFromSlug },
          });
        }
        await tx.packageBadge.deleteMany({ where: { packageId: id } });
        if (data.badges.length > 0) {
          await tx.packageBadge.createMany({
            data: data.badges.map((label, sortOrder) => ({ packageId: id, label, sortOrder })),
          });
        }
        return true;
      });
    } catch (error) {
      return translatePrismaError(error);
    }
  }

  async saveDepartures(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageDeparturesData,
    updatedById: string,
    today: string,
  ): Promise<boolean> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const { count } = await tx.package.updateMany({
          where: { id, updatedAt: expectedUpdatedAt },
          data: { dateMode: data.dateMode, faresByDeparture: data.faresByDeparture, updatedById },
        });
        if (count === 0) return false;
        const keep = data.departures.flatMap((row) => (row.id ? [row.id] : []));
        // Las salidas quitadas se van con sus tarifas, vuelos y hoteles (ON DELETE CASCADE).
        await tx.packageDeparture.deleteMany({ where: { packageId: id, id: { notIn: keep } } });
        // Fechas provisorias para poder intercambiar fechas sin chocar con el único (paquete, fecha).
        for (const [index, departureId] of keep.entries()) {
          await tx.packageDeparture.update({
            where: { id: departureId, packageId: id },
            data: { departureDate: toDate(addDays(PROVISIONAL_DATE, index)) },
          });
        }
        for (const [sortOrder, row] of data.departures.entries()) {
          const columns = {
            departureDate: toDate(row.departureDate),
            returnDate: toDate(row.returnDate),
            priceFromUsd: row.priceFromUsd,
            taxesUsd: row.taxesUsd,
            capacity: row.capacity,
            status: row.status,
            saleClosesAt: row.saleClosesAt,
            sortOrder,
          };
          if (row.id) {
            await tx.packageDeparture.update({
              where: { id: row.id, packageId: id },
              data: columns,
            });
          } else {
            await tx.packageDeparture.create({ data: { ...columns, packageId: id } });
          }
        }
        await this.applyPricing(tx, id, today);
        return true;
      });
    } catch (error) {
      return translatePrismaError(error);
    }
  }

  async saveFares(
    id: string,
    expectedUpdatedAt: Date,
    fares: FareData[],
    updatedById: string,
    today: string,
  ): Promise<boolean> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const { count } = await tx.package.updateMany({
          where: { id, updatedAt: expectedUpdatedAt },
          data: { updatedById },
        });
        if (count === 0) return false;
        const variants = await tx.packageFareVariant.findMany({ where: { packageId: id } });
        const variantId = new Map(
          variants.map((variant) => [variant.name.toLowerCase(), variant.id]),
        );
        let nextOrder = variants.reduce((max, variant) => Math.max(max, variant.sortOrder + 1), 0);
        for (const fare of fares) {
          const name = fare.variantName;
          if (name === null || variantId.has(name.toLowerCase())) continue;
          const created = await tx.packageFareVariant.create({
            data: { packageId: id, name, sortOrder: nextOrder++ },
          });
          variantId.set(name.toLowerCase(), created.id);
        }
        await tx.packageFare.deleteMany({ where: { packageId: id } });
        if (fares.length > 0) {
          // Sin total_per_person_usd ni total_cabin_usd: los calcula MySQL.
          await tx.packageFare.createMany({
            data: fares.map((fare, sortOrder) => ({
              packageId: id,
              departureId: fare.departureId,
              cabinCategoryId: fare.cabinCategoryId,
              variantId: fare.variantName
                ? (variantId.get(fare.variantName.toLowerCase()) ?? null)
                : null,
              isGuaranteed: fare.isGuaranteed,
              occupancy: fare.occupancy,
              programPriceUsd: fare.programPriceUsd,
              taxesUsd: fare.taxesUsd,
              previousPriceUsd: fare.previousPriceUsd,
              sortOrder,
            })),
          });
        }
        // Variantes que ya no usa ninguna tarifa ni ningún adicional.
        await tx.packageFareVariant.deleteMany({
          where: { packageId: id, fares: { none: {} }, extras: { none: {} } },
        });
        await this.applyPricing(tx, id, today);
        return true;
      });
    } catch (error) {
      return translatePrismaError(error);
    }
  }

  async saveItinerary(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageItineraryData,
    updatedById: string,
  ): Promise<boolean> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const { count } = await tx.package.updateMany({
          where: { id, updatedAt: expectedUpdatedAt },
          data: {
            updatedById,
            ...(data.duration
              ? { durationDays: data.duration.days, durationNights: data.duration.nights }
              : {}),
          },
        });
        if (count === 0) return false;
        await tx.packageItineraryDay.deleteMany({ where: { packageId: id } });
        if (data.days.length > 0) {
          await tx.packageItineraryDay.createMany({
            data: data.days.map((day, index) => ({
              packageId: id,
              dayNumber: index + 1,
              dayType: day.dayType,
              portId: day.portId,
              arrivalTime: toTime(day.arrivalTime),
              departureTime: toTime(day.departureTime),
              note: day.note,
              imageOverrideMediaId: day.imageMediaId,
              descriptionOverride: day.descriptionOverride,
            })),
          });
        }
        return true;
      });
    } catch (error) {
      return translatePrismaError(error);
    }
  }

  async saveTravel(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageTravelData,
    updatedById: string,
  ): Promise<boolean> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const { count } = await tx.package.updateMany({
          where: { id, updatedAt: expectedUpdatedAt },
          data: { includesFlights: data.includesFlights, updatedById },
        });
        if (count === 0) return false;
        await tx.packageFlightSegment.deleteMany({ where: { packageId: id } });
        await tx.packageHotelStay.deleteMany({ where: { packageId: id } });
        await tx.packageTransfer.deleteMany({ where: { packageId: id } });
        if (data.flights.length > 0) {
          await tx.packageFlightSegment.createMany({
            data: data.flights.map((segment, sortOrder) => ({
              packageId: id,
              segmentType: segment.segmentType,
              airlineName: segment.airlineName,
              departsAtLocal: toLocalDateTime(segment.departsAtLocal),
              arrivalTime: toTime(segment.arrivalTime),
              sortOrder,
            })),
          });
        }
        if (data.hotelStays.length > 0) {
          await tx.packageHotelStay.createMany({
            data: data.hotelStays.map((stay, sortOrder) => ({
              packageId: id,
              departureId: stay.departureId,
              timing: stay.timing,
              hotelName: stay.hotelName,
              city: stay.city,
              checkInDate: toDate(stay.checkInDate),
              checkOutDate: toDate(stay.checkOutDate),
              boardBasis: stay.boardBasis,
              sortOrder,
            })),
          });
        }
        if (data.transfers.length > 0) {
          await tx.packageTransfer.createMany({
            data: data.transfers.map((route, sortOrder) => ({ packageId: id, route, sortOrder })),
          });
        }
        return true;
      });
    } catch (error) {
      return translatePrismaError(error);
    }
  }

  async saveRoute(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageRouteData,
    updatedById: string,
  ): Promise<boolean> {
    try {
      const { count } = await this.prisma.package.updateMany({
        where: { id, updatedAt: expectedUpdatedAt },
        data: { ...data, updatedById },
      });
      return count > 0;
    } catch (error) {
      return translatePrismaError(error);
    }
  }

  /** Actualiza la versión (409 si cambió) y reemplaza los hijos dentro de la misma transacción. */
  private async replaceChildren(
    id: string,
    expectedUpdatedAt: Date,
    updatedById: string,
    columns: Prisma.PackageUpdateManyMutationInput,
    replace: (tx: Prisma.TransactionClient) => Promise<unknown>,
  ): Promise<boolean> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const { count } = await tx.package.updateMany({
          where: { id, updatedAt: expectedUpdatedAt },
          data: { ...columns, updatedById },
        });
        if (count === 0) return false;
        await replace(tx);
        return true;
      });
    } catch (error) {
      return translatePrismaError(error);
    }
  }

  saveInclusions(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageInclusionsData,
    updatedById: string,
  ): Promise<boolean> {
    return this.replaceChildren(id, expectedUpdatedAt, updatedById, {}, async (tx) => {
      await tx.packageInclusion.deleteMany({ where: { packageId: id } });
      if (data.items.length > 0) {
        await tx.packageInclusion.createMany({
          data: data.items.map((row, sortOrder) => ({ ...row, packageId: id, sortOrder })),
        });
      }
    });
  }

  saveHighlights(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageHighlightsData,
    updatedById: string,
  ): Promise<boolean> {
    return this.replaceChildren(id, expectedUpdatedAt, updatedById, {}, async (tx) => {
      await tx.packageHighlight.deleteMany({ where: { packageId: id } });
      if (data.cardIds.length > 0) {
        await tx.packageHighlight.createMany({
          data: data.cardIds.map((highlightCardId, sortOrder) => ({
            packageId: id,
            highlightCardId,
            sortOrder,
          })),
        });
      }
    });
  }

  saveSchedule(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageScheduleData,
    updatedById: string,
  ): Promise<boolean> {
    return this.replaceChildren(id, expectedUpdatedAt, updatedById, { ...data }, () =>
      Promise.resolve(),
    );
  }

  saveTerms(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageTermsData,
    updatedById: string,
  ): Promise<boolean> {
    const columns = {
      conditionsBody: data.conditionsBody,
      tipsIncluded: data.tipsIncluded,
      tipsPrepaidPerNightUsd: data.tipsPrepaidPerNightUsd,
      tipsOnboardPerNightUsd: data.tipsOnboardPerNightUsd,
    };
    return this.replaceChildren(id, expectedUpdatedAt, updatedById, columns, async (tx) => {
      await tx.packageCancellationTier.deleteMany({ where: { packageId: id } });
      await tx.packageExtra.deleteMany({ where: { packageId: id } });
      if (data.cancellationTiers.length > 0) {
        await tx.packageCancellationTier.createMany({
          data: data.cancellationTiers.map((tier, sortOrder) => ({
            ...tier,
            packageId: id,
            sortOrder,
          })),
        });
      }
      if (data.extras.length > 0) {
        await tx.packageExtra.createMany({
          data: data.extras.map((extra, sortOrder) => ({ ...extra, packageId: id, sortOrder })),
        });
      }
    });
  }

  async recalculatePricing(id: string, today: string): Promise<void> {
    await this.prisma.$transaction((tx) => this.applyPricing(tx, id, today));
  }

  /**
   * Escribe solo lo que cambió: así la tarea programada no toca `updated_at` de los paquetes sin
   * cambios (y no provoca 409 a quien los está editando).
   */
  private async applyPricing(
    tx: Prisma.TransactionClient,
    id: string,
    today: string,
  ): Promise<void> {
    const [current, departures, fares] = await Promise.all([
      tx.package.findUniqueOrThrow({
        where: { id },
        select: { minPriceUsd: true, nextDepartureDate: true },
      }),
      tx.packageDeparture.findMany({ where: { packageId: id } }),
      tx.packageFare.findMany({
        where: { packageId: id },
        select: { departureId: true, programPriceUsd: true, taxesUsd: true },
      }),
    ]);
    const pricing = computePricing(
      departures.map((departure) => ({
        id: departure.id,
        departureDate: fromDate(departure.departureDate),
        status: departure.status as DepartureStatus,
        priceFromUsd: money(departure.priceFromUsd),
      })),
      fares.map((fare) => ({
        departureId: fare.departureId,
        programPriceUsd: fare.programPriceUsd.toString(),
        taxesUsd: fare.taxesUsd.toString(),
      })),
      today,
    );
    const stored = new Map(departures.map((departure) => [departure.id, departure.priceFromUsd]));
    for (const [departureId, priceFromUsd] of pricing.departurePrices) {
      if (stored.get(departureId)?.equals(priceFromUsd)) continue;
      await tx.packageDeparture.update({ where: { id: departureId }, data: { priceFromUsd } });
    }
    const next = current.nextDepartureDate ? fromDate(current.nextDepartureDate) : null;
    if (
      usdOrNull(current.minPriceUsd) === pricing.minPriceUsd &&
      next === pricing.nextDepartureDate
    ) {
      return;
    }
    await tx.package.update({
      where: { id },
      data: {
        minPriceUsd: pricing.minPriceUsd,
        nextDepartureDate: pricing.nextDepartureDate ? toDate(pricing.nextDepartureDate) : null,
      },
    });
  }
}
