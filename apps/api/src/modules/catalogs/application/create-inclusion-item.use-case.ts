import { Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import {
  INCLUSION_ITEM_REPOSITORY,
  type InclusionItemData,
  type InclusionItemRecord,
  type InclusionItemRepository,
} from '../domain/inclusion-item.js';
import {
  checkInclusionLabel,
  inclusionItemSnapshot,
  normalizeInclusionItem,
  rethrowInclusionDuplicate,
} from './inclusion-item-support.js';

/** HU-CRU-07: alta desde el catálogo. Texto repetido → 409 con el existente (criterio 2). */
@Injectable()
export class CreateInclusionItemUseCase {
  constructor(
    @Inject(INCLUSION_ITEM_REPOSITORY) private readonly items: InclusionItemRepository,
    private readonly audit: AuditService,
  ) {}

  async execute(input: InclusionItemData, actor: ActorContext): Promise<InclusionItemRecord> {
    const data = normalizeInclusionItem(input);
    await checkInclusionLabel(this.items, data.label);
    const item = await this.items.create(data).catch(rethrowInclusionDuplicate(data.label));
    await this.audit.record({
      userId: actor.actorId,
      action: 'inclusion_item.create',
      entity: 'inclusion_items',
      entityId: item.id,
      after: inclusionItemSnapshot(item),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return item;
  }
}
