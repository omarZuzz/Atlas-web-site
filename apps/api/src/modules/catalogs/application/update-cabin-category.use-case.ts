import { Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import {
  CABIN_CATEGORY_REPOSITORY,
  type CabinCategoryData,
  type CabinCategoryRepository,
} from '../domain/cabin-category.js';
import {
  attachCabinPhoto,
  cabinSnapshot,
  findCabinOrFail,
  prepareCabinCategory,
  rethrowCabinDuplicate,
  type CabinCategoryView,
} from './cabin-category-support.js';

/** HU-CRU-03 · criterio 1: los paquetes que la usan muestran la descripción y la foto nuevas. */
@Injectable()
export class UpdateCabinCategoryUseCase {
  constructor(
    @Inject(CABIN_CATEGORY_REPOSITORY) private readonly cabins: CabinCategoryRepository,
    private readonly media: MediaLookupService,
    private readonly audit: AuditService,
  ) {}

  async execute(
    shipId: string,
    id: string,
    input: CabinCategoryData,
    actor: ActorContext,
  ): Promise<CabinCategoryView> {
    const before = await findCabinOrFail(this.cabins, shipId, id);
    const data = await prepareCabinCategory(this.cabins, this.media, shipId, input, id);
    const category = await this.cabins.update(id, data).catch(rethrowCabinDuplicate);
    await this.audit.record({
      userId: actor.actorId,
      action: 'cabin_category.update',
      entity: 'cabin_categories',
      entityId: id,
      before: cabinSnapshot(before),
      after: cabinSnapshot(category),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return attachCabinPhoto(this.media, category);
  }
}
