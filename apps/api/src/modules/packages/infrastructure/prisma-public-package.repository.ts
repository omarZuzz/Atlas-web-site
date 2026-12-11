import { Injectable } from '@nestjs/common';
import type { PublicPackageSort } from '@atlas/shared';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import type {
  PublicPackageFilter,
  PublicPackageRepository,
  PublicPackageSummary,
} from '../domain/public-package.js';

/** Columnas `DATE`: medianoche UTC ↔ `AAAA-MM-DD`. */
const toDate = (date: string): Date => new Date(`${date}T00:00:00Z`);
const fromDate = (date: Date): string => date.toISOString().slice(0, 10);

/** Salida a la venta: activa, no zarpó (día de Santiago) y su venta no cerró. */
const onSale = (now: Date, today: string): Prisma.PackageDepartureWhereInput => ({
  status: 'ACTIVE',
  departureDate: { gte: toDate(today) },
  OR: [{ saleClosesAt: null }, { saleClosesAt: { gt: now } }],
});

/** Lo mismo que `isPubliclyVisible` de `@atlas/shared`, en SQL. */
const visible = (now: Date, today: string): Prisma.PackageWhereInput => ({
  status: 'PUBLISHED',
  saleDeadlineAt: { gt: now },
  departures: { some: onSale(now, today) },
});

const select = (now: Date, today: string) =>
  ({
    id: true,
    slug: true,
    title: true,
    summary: true,
    durationDays: true,
    durationNights: true,
    shipId: true,
    regionId: true,
    departurePortId: true,
    coverMediaId: true,
    minPriceUsd: true,
    nextDepartureDate: true,
    badges: { select: { label: true }, orderBy: { sortOrder: 'asc' } },
    departures: {
      where: onSale(now, today),
      select: { departureDate: true },
      orderBy: { departureDate: 'asc' },
    },
    itineraryDays: {
      where: { portId: { not: null } },
      select: { portId: true },
      orderBy: { dayNumber: 'asc' },
    },
  }) as const satisfies Prisma.PackageSelect;
type Row = Prisma.PackageGetPayload<{ select: ReturnType<typeof select> }>;

const ORDER: Record<PublicPackageSort, Prisma.PackageOrderByWithRelationInput[]> = {
  'next-departure': [{ nextDepartureDate: 'asc' }, { id: 'asc' }],
  'price-asc': [{ minPriceUsd: 'asc' }, { nextDepartureDate: 'asc' }, { id: 'asc' }],
  recent: [{ publishedAt: 'desc' }, { id: 'asc' }],
};

const toSummary = (row: Row): PublicPackageSummary => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  summary: row.summary,
  durationDays: row.durationDays,
  durationNights: row.durationNights,
  shipId: row.shipId,
  regionId: row.regionId,
  departurePortId: row.departurePortId,
  coverMediaId: row.coverMediaId,
  badges: row.badges.map((badge) => badge.label),
  minPriceUsd: row.minPriceUsd?.toFixed(2) ?? null,
  nextDepartureDate: row.nextDepartureDate ? fromDate(row.nextDepartureDate) : null,
  departureDates: row.departures.map((departure) => fromDate(departure.departureDate)),
  itineraryPortIds: row.itineraryDays.flatMap((day) => (day.portId ? [day.portId] : [])),
});

/** Sitio público (D-77): solo lectura de los paquetes que se ven en el sitio. */
@Injectable()
export class PrismaPublicPackageRepository implements PublicPackageRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listVisible(
    filter: PublicPackageFilter,
  ): Promise<{ items: PublicPackageSummary[]; totalItems: number }> {
    const { now, today } = filter;
    const where: Prisma.PackageWhereInput = {
      AND: [
        visible(now, today),
        filter.regionId ? { regionId: filter.regionId } : {},
        filter.shipIds ? { shipId: { in: filter.shipIds } } : {},
        filter.departureRange
          ? {
              departures: {
                some: {
                  AND: [
                    onSale(now, today),
                    {
                      departureDate: {
                        gte: toDate(filter.departureRange.from),
                        lt: toDate(filter.departureRange.to),
                      },
                    },
                  ],
                },
              },
            }
          : {},
      ],
    };
    const [rows, totalItems] = await this.prisma.$transaction([
      this.prisma.package.findMany({
        where,
        orderBy: ORDER[filter.sort],
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize,
        select: select(now, today),
      }),
      this.prisma.package.count({ where }),
    ]);
    return { items: rows.map(toSummary), totalItems };
  }

  async findAllVisible(now: Date, today: string): Promise<PublicPackageSummary[]> {
    const rows = await this.prisma.package.findMany({
      where: visible(now, today),
      orderBy: ORDER['next-departure'],
      select: select(now, today),
    });
    return rows.map(toSummary);
  }

  async findIdBySlug(slug: string): Promise<string | null> {
    const row = await this.prisma.package.findUnique({ where: { slug }, select: { id: true } });
    return row?.id ?? null;
  }

  async findCurrentSlug(oldSlug: string): Promise<string | null> {
    const row = await this.prisma.packageSlugRedirect.findUnique({
      where: { oldSlug },
      select: { package: { select: { slug: true } } },
    });
    return row?.package.slug ?? null;
  }
}
