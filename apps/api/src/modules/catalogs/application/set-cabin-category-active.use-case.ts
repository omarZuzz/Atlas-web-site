import { Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import {
  CABIN_CATEGORY_REPOSITORY,
  type CabinCategoryRepository,
} from '../domain/cabin-category.js';
import {
  attachCabinPhoto,
  findCabinOrFail,
  type CabinCategoryView,
} from './cabin-category-support.js';

/**
 * HU-CRU-03 · criterio 2: inactiva no se ofrece en tarifas nuevas; las que ya la usan no cambian.
 * Si el barco se queda sin categorías activas, sale del selector del paquete (D-36).
 */
@Injectable()
export class SetCabinCategoryActiveUseCase {
  constructor(
    @Inject(CABIN_CATEGORY_REPOSITORY) private readonly cabins: CabinCategoryRepository,
    private readonly media: MediaLookupService,
    private readonly audit: AuditService,
  ) {}

  async execute(
    shipId: string,
    id: string,
    isActive: boolean,
    actor: ActorContext,
  ): Promise<CabinCategoryView> {
    const before = await findCabinOrFail(this.cabins, shipId, id);
    if (before.isActive === isActive) return attachCabinPhoto(this.media, before);
    const category = await this.cabins.setActive(id, isActive);
    await this.audit.record({
      userId: actor.actorId,
      action: isActive ? 'cabin_category.activate' : 'cabin_category.deactivate',
      entity: 'cabin_categories',
      entityId: id,
      before: { isActive: before.isActive },
      after: { isActive },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return attachCabinPhoto(this.media, category);
  }
}
