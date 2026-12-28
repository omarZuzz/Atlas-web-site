import { Inject, Injectable } from '@nestjs/common';
import type { CatalogListFilter, CatalogPage } from '../../../shared/catalog/catalog-list.js';
import {
  SPECIAL_EVENT_REPOSITORY,
  type SpecialEventRecord,
  type SpecialEventRepository,
} from '../domain/special-event.js';

/** HU-CRU-09: listado de eventos con búsqueda y filtro de estado. */
@Injectable()
export class ListSpecialEventsUseCase {
  constructor(@Inject(SPECIAL_EVENT_REPOSITORY) private readonly events: SpecialEventRepository) {}

  execute(filter: CatalogListFilter): Promise<CatalogPage<SpecialEventRecord>> {
    return this.events.list(filter);
  }
}
