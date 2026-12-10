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
  findInclusionItemOrFail,
  inclusionItemSnapshot,
  normalizeInclusionItem,
  rethrowInclusionDuplicate,
} from './inclusion-item-support.js';

/** HU-CRU-07: edita el ítem; los paquetes que lo marcan muestran el texto nuevo. */
@Injectable()
export class UpdateInclusionItemUseCase {
  constructor(
    @Inject(INCLUSION_ITEM_REPOSITORY) private readonly items: InclusionItemRepository,
    private readonly audit: AuditService,
  ) {}

  async execute(
    id: string,
    input: InclusionItemData,
    actor: ActorContext,
  ): Promise<InclusionItemRecord> {
    const before = await findInclusionItemOrFail(this.items, id);
    const data = normalizeInclusionItem(input);
    await checkInclusionLabel(this.items, data.label, id);
    const item = await this.items.update(id, data).catch(rethrowInclusionDuplicate(data.label));
    await this.audit.record({
      userId: actor.actorId,
      action: 'inclusion_item.update',
      entity: 'inclusion_items',
      entityId: id,
      before: inclusionItemSnapshot(before),
      after: inclusionItemSnapshot(item),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return item;
  }
}
