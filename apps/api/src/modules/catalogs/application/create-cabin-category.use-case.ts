import { Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import {
  CABIN_CATEGORY_REPOSITORY,
  type CabinCategoryData,
  type CabinCategoryRepository,
} from '../domain/cabin-category.js';
import { SHIP_REPOSITORY, type ShipRepository } from '../domain/ship.js';
import {
  attachCabinPhoto,
  cabinSnapshot,
  findShipForCabinsOrFail,
  prepareCabinCategory,
  rethrowCabinDuplicate,
  type CabinCategoryView,
} from './cabin-category-support.js';

/** HU-CRU-03: agrega la categoría al final del orden del barco, activa. */
@Injectable()
export class CreateCabinCategoryUseCase {
  constructor(
    @Inject(SHIP_REPOSITORY) private readonly ships: ShipRepository,
    @Inject(CABIN_CATEGORY_REPOSITORY) private readonly cabins: CabinCategoryRepository,
    private readonly media: MediaLookupService,
    private readonly audit: AuditService,
  ) {}

  async execute(
    shipId: string,
    input: CabinCategoryData,
    actor: ActorContext,
  ): Promise<CabinCategoryView> {
    await findShipForCabinsOrFail(this.ships, shipId);
    const data = await prepareCabinCategory(this.cabins, this.media, shipId, input);
    const sortOrder = await this.cabins.nextSortOrder(shipId);
    const category = await this.cabins.create(shipId, data, sortOrder).catch(rethrowCabinDuplicate);
    await this.audit.record({
      userId: actor.actorId,
      action: 'cabin_category.create',
      entity: 'cabin_categories',
      entityId: category.id,
      after: cabinSnapshot(category),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return attachCabinPhoto(this.media, category);
  }
}
