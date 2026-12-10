import { Inject, Injectable } from '@nestjs/common';
import type { CatalogPage } from '../../../shared/catalog/catalog-list.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import { SHIP_REPOSITORY, type ShipListFilter, type ShipRepository } from '../domain/ship.js';
import { attachGalleries, type ShipView } from './ship-view.js';

/** HU-CRU-02: listado de barcos con búsqueda, estado y naviera. */
@Injectable()
export class ListShipsUseCase {
  constructor(
    @Inject(SHIP_REPOSITORY) private readonly ships: ShipRepository,
    private readonly media: MediaLookupService,
  ) {}

  async execute(filter: ShipListFilter): Promise<CatalogPage<ShipView>> {
    const page = await this.ships.list(filter);
    return { ...page, items: await attachGalleries(this.media, page.items) };
  }
}
