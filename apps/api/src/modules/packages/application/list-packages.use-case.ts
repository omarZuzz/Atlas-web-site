import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import {
  PACKAGE_EXPIRING_DAYS,
  endOfBusinessDay,
  startOfBusinessDay,
  type PackageListCounts,
  type PackageListItem,
  type PackageListTab,
  type PackageValidityFilter,
} from '@atlas/shared';
import { CatalogLookupService } from '../../catalogs/application/catalog-lookup.service.js';
import { UserAccountsService } from '../../users/application/user-accounts.service.js';
import { PACKAGE_REPOSITORY, type PackageRepository } from '../domain/package.js';
import { PackageStatus, toVisibleStatus } from '../domain/package-status.js';
import { PACKAGE_MESSAGES } from './package-messages.js';

export interface ListPackagesQuery {
  page: number;
  pageSize: number;
  tab?: PackageListTab;
  search?: string;
  cruiseLineId?: string;
  shipId?: string;
  regionId?: string;
  specialEventId?: string;
  validity?: PackageValidityFilter;
  /** AAAA-MM-DD de Santiago, ambos días incluidos. */
  createdFrom?: string;
  createdTo?: string;
}

export interface ListPackagesResult {
  items: PackageListItem[];
  totalItems: number;
  counts: PackageListCounts;
}

/** HU-CRU-24 · Listado del panel con pestañas, filtros combinables y contadores. */
@Injectable()
export class ListPackagesUseCase {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    private readonly catalogs: CatalogLookupService,
    private readonly users: UserAccountsService,
  ) {}

  async execute(query: ListPackagesQuery, now: Date = new Date()): Promise<ListPackagesResult> {
    if (query.createdFrom && query.createdTo && query.createdFrom > query.createdTo) {
      throw new BadRequestException(PACKAGE_MESSAGES.createdRangeInverted);
    }
    const { items, totalItems, counts } = await this.packages.list({
      page: query.page,
      pageSize: query.pageSize,
      tab: query.tab ?? 'ALL',
      search: query.search,
      shipIds: await this.shipIds(query),
      regionId: query.regionId,
      specialEventId: query.specialEventId,
      validity: query.validity,
      createdFrom: query.createdFrom ? startOfBusinessDay(query.createdFrom) : undefined,
      createdTo: query.createdTo ? endOfBusinessDay(query.createdTo) : undefined,
      now,
    });
    const [ships, users] = await Promise.all([
      this.catalogs.shipNames(items.map((item) => item.shipId)),
      this.users.namesByIds(items.flatMap((item) => (item.createdById ? [item.createdById] : []))),
    ]);
    const soon = now.getTime() + PACKAGE_EXPIRING_DAYS * 86_400_000;
    return {
      totalItems,
      counts,
      items: items.map((item) => ({
        id: item.id,
        title: item.title,
        slug: item.slug,
        shipName: ships.get(item.shipId)?.name ?? '',
        cruiseLineName: ships.get(item.shipId)?.cruiseLineName ?? '',
        status: toVisibleStatus(item.status),
        minPriceUsd: item.minPriceUsd,
        nextDepartureDate: item.nextDepartureDate
          ? item.nextDepartureDate.toISOString().slice(0, 10)
          : null,
        saleDeadlineAt: item.saleDeadlineAt?.toISOString() ?? null,
        expiringSoon:
          item.status === PackageStatus.PUBLISHED &&
          item.saleDeadlineAt !== null &&
          item.saleDeadlineAt.getTime() > now.getTime() &&
          item.saleDeadlineAt.getTime() <= soon,
        createdByName: item.createdById ? (users.get(item.createdById) ?? null) : null,
        createdAt: item.createdAt.toISOString(),
        updatedAt: item.updatedAt.toISOString(),
      })),
    };
  }

  /** La naviera se traduce a sus barcos; con barco y naviera, el barco debe ser de ella. */
  private async shipIds(query: ListPackagesQuery): Promise<string[] | undefined> {
    if (!query.cruiseLineId) return query.shipId ? [query.shipId] : undefined;
    const ofLine = await this.catalogs.shipIdsOfCruiseLine(query.cruiseLineId);
    return query.shipId ? ofLine.filter((id) => id === query.shipId) : ofLine;
  }
}
