import { Injectable } from '@nestjs/common';
import {
  addDays,
  type DepartureStatus,
  type PackageDateMode,
  type PenaltyType,
} from '@atlas/shared';
import { translatePrismaError } from '../../../shared/prisma/prisma-errors.js';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import type {
  NewPackageData,
  PackageGeneralData,
  PackageListFilter,
  PackageListRow,
  PackageRecord,
  PackageRepository,
} from '../domain/package.js';
import type { FareData, PackageDeparturesData } from '../domain/package-dates.js';
import { computePricing } from '../domain/package-pricing.js';
import type { PackageStatus } from '../domain/package-status.js';

const include = {
  badges: { select: { label: true }, orderBy: { sortOrder: 'asc' } },
  cancellationTiers: { orderBy: { sortOrder: 'asc' } },
  inclusions: { orderBy: { sortOrder: 'asc' } },
  departures: { orderBy: { departureDate: 'asc' } },
  fareVariants: { orderBy: { sortOrder: 'asc' } },
  fares: { orderBy: { sortOrder: 'asc' } },
} as const satisfies Prisma.PackageInclude;
type Row = Prisma.PackageGetPayload<{ include: typeof include }>;

const money = (value: Prisma.Decimal | null): string | null => (value ? value.toString() : null);
/** Precios del paso 2 siempre con 2 decimales (`799.00`), como los calcula `computePricing`. */
const usd = (value: Prisma.Decimal): string => value.toFixed(2);
const usdOrNull = (value: Prisma.Decimal | null): string | null => (value ? usd(value) : null);

/** Columnas `DATE`: medianoche UTC ↔ `AAAA-MM-DD`. */
const toDate = (date: string): Date => new Date(`${date}T00:00:00Z`);
const fromDate = (date: Date): string => date.toISOString().slice(0, 10);

/**
 * Fecha provisoria para mover las salidas antes de reasignar sus fechas (único paquete + fecha). En
 * el pasado lejano, para cumplir el CHECK `return_date >= departure_date`.
 */
const PROVISIONAL_DATE = '1000-01-01';

const toRecord = (row: Row): PackageRecord => ({
  id: row.id,
  status: row.status as PackageStatus,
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
  coverMediaId: data.coverMediaId,
  pdfMediaId: data.pdfMediaId,
  pdfUrl: data.pdfUrl,
  metaTitle: data.metaTitle,
  metaDescription: data.metaDescription,
});

@Injectable()
export class PrismaPackageRepository implements PackageRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(filter: PackageListFilter): Promise<{ items: PackageListRow[]; totalItems: number }> {
    const where: Prisma.PackageWhereInput = {
      status: { not: 'TRASHED' },
      ...(filter.search ? { title: { contains: filter.search } } : {}),
    };
    const [rows, totalItems] = await this.prisma.$transaction([
      this.prisma.package.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize,
        select: { id: true, title: true, slug: true, shipId: true, status: true, updatedAt: true },
      }),
      this.prisma.package.count({ where }),
    ]);
    return {
      totalItems,
      items: rows.map((row) => ({ ...row, status: row.status as PackageStatus })),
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

  async saveGeneral(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageGeneralData,
    updatedById: string,
  ): Promise<boolean> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const { count } = await tx.package.updateMany({
          where: { id, updatedAt: expectedUpdatedAt },
          data: { ...generalColumns(data), updatedById },
        });
        if (count === 0) return false;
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
