import { Inject, Injectable } from '@nestjs/common';
import {
  CRUISE_TYPES,
  PUBLIC_FILTER_MONTHS,
  toBusinessDate,
  type PublicPackageFilters,
} from '@atlas/shared';
import { minUsd } from '../domain/package-pricing.js';
import {
  hasDateIn,
  monthRange,
  PUBLIC_PACKAGE_REPOSITORY,
  upcomingMonths,
  type PublicPackageRepository,
  type PublicPackageSummary,
} from '../domain/public-package.js';
import { PublicPackageViews, toPublicImage } from './public-package-views.js';

type CruiseLineFilter = PublicPackageFilters['cruiseLines'][number];

/**
 * Sitio público (D-77): regiones, meses y navieras con paquetes a la venta y su contador real
 * ("Diseña tu próxima historia", buscador y navieras del inicio).
 */
@Injectable()
export class GetPublicPackageFiltersUseCase {
  constructor(
    @Inject(PUBLIC_PACKAGE_REPOSITORY) private readonly packages: PublicPackageRepository,
    private readonly views: PublicPackageViews,
  ) {}

  async execute(now: Date = new Date()): Promise<PublicPackageFilters> {
    const today = toBusinessDate(now);
    // Vienen por la salida más próxima: el primero de cada región pone la foto de su tarjeta.
    const all = await this.packages.findAllVisible(now, today);
    const context = await this.views.context(all);

    const byRegion = new Map<string, PublicPackageSummary[]>();
    for (const summary of all) {
      byRegion.set(summary.regionId, [...(byRegion.get(summary.regionId) ?? []), summary]);
    }
    const regions = [...byRegion].flatMap(([regionId, rows]) => {
      const region = context.regions.get(regionId);
      return region && rows[0] ? [{ region, rows, first: rows[0] }] : [];
    });
    regions.sort(
      (a, b) =>
        a.region.sortOrder - b.region.sortOrder || a.region.name.localeCompare(b.region.name, 'es'),
    );

    const lines = new Map<string, CruiseLineFilter>();
    for (const summary of all) {
      const ship = context.ships.get(summary.shipId);
      if (!ship) continue;
      const line = lines.get(ship.cruiseLine.id) ?? {
        id: ship.cruiseLine.id,
        name: ship.cruiseLine.name,
        logo: toPublicImage(ship.cruiseLine.logo),
        packageCount: 0,
        departureCount: 0,
        minPriceUsd: null,
      };
      line.packageCount += 1;
      line.departureCount += summary.departureDates.length;
      line.minPriceUsd = minUsd(line.minPriceUsd, summary.minPriceUsd);
      lines.set(line.id, line);
    }

    return {
      regions: regions.map(({ region, rows, first }) => ({
        slug: region.slug,
        name: region.name,
        packageCount: rows.length,
        cover: this.views.cover(first, context),
      })),
      months: upcomingMonths(today, PUBLIC_FILTER_MONTHS).map((month) => {
        const range = monthRange(month, today);
        return {
          month,
          packageCount: all.filter((summary) => hasDateIn(summary.departureDates, range)).length,
        };
      }),
      cruiseLines: [...lines.values()].sort((a, b) => a.name.localeCompare(b.name, 'es')),
      // D-86: un barco sin datos cuenta como marítimo, igual que en la tarjeta.
      cruiseTypes: CRUISE_TYPES.map((cruiseType) => ({
        cruiseType,
        packageCount: all.filter(
          (summary) => (context.ships.get(summary.shipId)?.cruiseType ?? 'MARITIME') === cruiseType,
        ).length,
      })).filter((row) => row.packageCount > 0),
    };
  }
}
