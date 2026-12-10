import { ConflictException, Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { ReferencedEntryError } from '../../../shared/persistence/persistence-errors.js';
import { AuditService } from '../../audit/application/audit.service.js';
import {
  INCLUSION_ITEM_REPOSITORY,
  type InclusionItemRepository,
} from '../domain/inclusion-item.js';
import { INCLUSION_ITEM_MESSAGES } from './catalog-messages.js';
import { CatalogUsageRegistry } from './catalog-usage.registry.js';
import { findInclusionItemOrFail, inclusionItemSnapshot } from './inclusion-item-support.js';

/**
 * Un ítem marcado en paquetes no se elimina, solo se desactiva (D-32). Si está entre los
 * habituales de una naviera, se quita de esa lista con él (llave CASCADE).
 */
@Injectable()
export class DeleteInclusionItemUseCase {
  constructor(
    @Inject(INCLUSION_ITEM_REPOSITORY) private readonly items: InclusionItemRepository,
    private readonly usages: CatalogUsageRegistry,
    private readonly audit: AuditService,
  ) {}

  async execute(id: string, actor: ActorContext): Promise<void> {
    const item = await findInclusionItemOrFail(this.items, id);
    const used = await this.usages.count('inclusion_item', id);
    if (used > 0) throw new ConflictException(INCLUSION_ITEM_MESSAGES.inUse(used));
    await this.items.delete(id).catch((error: unknown) => {
      if (error instanceof ReferencedEntryError) {
        throw new ConflictException(INCLUSION_ITEM_MESSAGES.inUseUnknown);
      }
      throw error;
    });
    await this.audit.record({
      userId: actor.actorId,
      action: 'inclusion_item.delete',
      entity: 'inclusion_items',
      entityId: id,
      before: inclusionItemSnapshot(item),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
  }
}
