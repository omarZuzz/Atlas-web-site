import { Inject, Injectable } from '@nestjs/common';
import type { CatalogListFilter, CatalogPage } from '../../../shared/catalog/catalog-list.js';
import { REGION_REPOSITORY, type RegionRecord, type RegionRepository } from '../domain/region.js';

/** HU-CRU-09: listado de regiones con búsqueda y filtro de estado, en su orden. */
@Injectable()
export class ListRegionsUseCase {
  constructor(@Inject(REGION_REPOSITORY) private readonly regions: RegionRepository) {}

  execute(filter: CatalogListFilter): Promise<CatalogPage<RegionRecord>> {
    return this.regions.list(filter);
  }
}
