import { Inject, Injectable } from '@nestjs/common';
import type { PackageListItem } from '@atlas/shared';
import { CatalogLookupService } from '../../catalogs/application/catalog-lookup.service.js';
import {
  PACKAGE_REPOSITORY,
  type PackageListFilter,
  type PackageRepository,
} from '../domain/package.js';
import { toVisibleStatus } from '../domain/package-status.js';

/** Listado mínimo del panel (el completo, con filtros, llega en el módulo 07). */
@Injectable()
export class ListPackagesUseCase {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    private readonly catalogs: CatalogLookupService,
  ) {}

  async execute(
    filter: PackageListFilter,
  ): Promise<{ items: PackageListItem[]; totalItems: number }> {
    const { items, totalItems } = await this.packages.list(filter);
    const ships = await this.catalogs.shipNames(items.map((item) => item.shipId));
    return {
      totalItems,
      items: items.map((item) => ({
        id: item.id,
        title: item.title,
        slug: item.slug,
        shipName: ships.get(item.shipId)?.name ?? '',
        cruiseLineName: ships.get(item.shipId)?.cruiseLineName ?? '',
        status: toVisibleStatus(item.status),
        updatedAt: item.updatedAt.toISOString(),
      })),
    };
  }
}
