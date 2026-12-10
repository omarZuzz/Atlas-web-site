import { Inject, Injectable } from '@nestjs/common';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import {
  CABIN_CATEGORY_REPOSITORY,
  type CabinCategoryRepository,
} from '../domain/cabin-category.js';
import { SHIP_REPOSITORY, type ShipRepository } from '../domain/ship.js';
import {
  attachCabinPhotos,
  findShipForCabinsOrFail,
  type CabinCategoryView,
} from './cabin-category-support.js';

/** HU-CRU-03: categorías del barco en su orden, activas e inactivas. */
@Injectable()
export class ListCabinCategoriesUseCase {
  constructor(
    @Inject(SHIP_REPOSITORY) private readonly ships: ShipRepository,
    @Inject(CABIN_CATEGORY_REPOSITORY) private readonly cabins: CabinCategoryRepository,
    private readonly media: MediaLookupService,
  ) {}

  async execute(shipId: string): Promise<CabinCategoryView[]> {
    await findShipForCabinsOrFail(this.ships, shipId);
    return attachCabinPhotos(this.media, await this.cabins.listByShip(shipId));
  }
}
