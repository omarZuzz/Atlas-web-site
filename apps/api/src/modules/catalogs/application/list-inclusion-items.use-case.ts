import { Inject, Injectable } from '@nestjs/common';
import type { CatalogListFilter, CatalogPage } from '../../../shared/catalog/catalog-list.js';
import {
  INCLUSION_ITEM_REPOSITORY,
  type InclusionItemRecord,
  type InclusionItemRepository,
} from '../domain/inclusion-item.js';

/** HU-CRU-07: listado de la lista maestra con búsqueda y filtro de estado. */
@Injectable()
export class ListInclusionItemsUseCase {
  constructor(@Inject(INCLUSION_ITEM_REPOSITORY) private readonly items: InclusionItemRepository) {}

  execute(filter: CatalogListFilter): Promise<CatalogPage<InclusionItemRecord>> {
    return this.items.list(filter);
  }
}
