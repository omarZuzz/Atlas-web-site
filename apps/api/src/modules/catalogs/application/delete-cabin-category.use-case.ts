import { ConflictException, Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { ReferencedEntryError } from '../../../shared/persistence/persistence-errors.js';
import { AuditService } from '../../audit/application/audit.service.js';
import {
  CABIN_CATEGORY_REPOSITORY,
  type CabinCategoryRepository,
} from '../domain/cabin-category.js';
import { CABIN_CATEGORY_MESSAGES } from './catalog-messages.js';
import { CatalogUsageRegistry } from './catalog-usage.registry.js';
import { cabinSnapshot, findCabinOrFail } from './cabin-category-support.js';

/** HU-CRU-03 · criterio 2: con tarifas en paquetes no se elimina, solo se desactiva (D-32). */
@Injectable()
export class DeleteCabinCategoryUseCase {
  constructor(
    @Inject(CABIN_CATEGORY_REPOSITORY) private readonly cabins: CabinCategoryRepository,
    private readonly usages: CatalogUsageRegistry,
    private readonly audit: AuditService,
  ) {}

  async execute(shipId: string, id: string, actor: ActorContext): Promise<void> {
    const category = await findCabinOrFail(this.cabins, shipId, id);
    const used = await this.usages.count('cabin_category', id);
    if (used > 0) throw new ConflictException(CABIN_CATEGORY_MESSAGES.inUse(used));
    await this.cabins.delete(id).catch((error: unknown) => {
      if (error instanceof ReferencedEntryError) {
        throw new ConflictException(CABIN_CATEGORY_MESSAGES.inUse(1));
      }
      throw error;
    });
    await this.audit.record({
      userId: actor.actorId,
      action: 'cabin_category.delete',
      entity: 'cabin_categories',
      entityId: id,
      before: cabinSnapshot(category),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
  }
}
