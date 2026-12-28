import { Inject, Injectable } from '@nestjs/common';
import {
  toBusinessDate,
  type CruiseType,
  type PublicPackageCard,
  type PublicPackageSort,
} from '@atlas/shared';
import { CatalogLookupService } from '../../catalogs/application/catalog-lookup.service.js';
import { DestinationLookupService } from '../../destinations/application/destination-lookup.service.js';
import {
  monthRange,
  PUBLIC_PACKAGE_REPOSITORY,
  type PublicPackageRepository,
} from '../domain/public-package.js';
import { PublicPackageViews } from './public-package-views.js';

export interface ListPublicPackagesQuery {
  page: number;
  pageSize: number;
  /** Slug de la región. */
  region?: string;
  cruiseLineId?: string;
  /** `AAAA-MM`. */
  month?: string;
  /** D-86: marítimo o fluvial. */
  cruiseType?: CruiseType;
  sort?: PublicPackageSort;
}

export interface ListPublicPackagesResult {
  items: PublicPackageCard[];
  totalItems: number;
}

const EMPTY: ListPublicPackagesResult = { items: [], totalItems: 0 };

/** Sitio público (D-77): paquetes que se ven en el sitio, con filtros combinables. */
@Injectable()
export class ListPublicPackagesUseCase {
  constructor(
    @Inject(PUBLIC_PACKAGE_REPOSITORY) private readonly packages: PublicPackageRepository,
    private readonly catalogs: CatalogLookupService,
    private readonly destinations: DestinationLookupService,
    private readonly views: PublicPackageViews,
  ) {}

  async execute(
    query: ListPublicPackagesQuery,
    now: Date = new Date(),
  ): Promise<ListPublicPackagesResult> {
    const today = toBusinessDate(now);
    // Una región que no existe no tiene paquetes: lista vacía, no error (la URL es pública).
    const region = query.region ? await this.destinations.regionBySlug(query.region) : undefined;
    if (region === null) return EMPTY;
    const { items, totalItems } = await this.packages.listVisible({
      now,
      today,
      regionId: region?.id,
      shipIds: await this.shipIds(query),
      departureRange: query.month ? monthRange(query.month, today) : undefined,
      sort: query.sort ?? 'next-departure',
      page: query.page,
      pageSize: query.pageSize,
    });
    return { items: await this.views.cards(items), totalItems };
  }

  /** Barcos que cumplen la naviera y el tipo pedidos (ambos se combinan); sin filtros, todos. */
  private async shipIds({ cruiseLineId, cruiseType }: ListPublicPackagesQuery) {
    const [ofLine, ofType] = await Promise.all([
      cruiseLineId ? this.catalogs.shipIdsOfCruiseLine(cruiseLineId) : undefined,
      cruiseType ? this.catalogs.shipIdsOfCruiseType(cruiseType) : undefined,
    ]);
    if (!ofLine || !ofType) return ofLine ?? ofType;
    const typed = new Set(ofType);
    return ofLine.filter((id) => typed.has(id));
  }
}
