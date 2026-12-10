import { Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import {
  INCLUSION_ITEM_REPOSITORY,
  type InclusionItemRecord,
  type InclusionItemRepository,
} from '../domain/inclusion-item.js';
import { findInclusionItemOrFail } from './inclusion-item-support.js';

/** HU-CRU-07: inactivo sale de los selectores; los paquetes que lo marcan no cambian. */
@Injectable()
export class SetInclusionItemActiveUseCase {
  constructor(
    @Inject(INCLUSION_ITEM_REPOSITORY) private readonly items: InclusionItemRepository,
    private readonly audit: AuditService,
  ) {}

  async execute(id: string, isActive: boolean, actor: ActorContext): Promise<InclusionItemRecord> {
    const before = await findInclusionItemOrFail(this.items, id);
    if (before.isActive === isActive) return before;
    const item = await this.items.setActive(id, isActive);
    await this.audit.record({
      userId: actor.actorId,
      action: isActive ? 'inclusion_item.activate' : 'inclusion_item.deactivate',
      entity: 'inclusion_items',
      entityId: id,
      before: { isActive: before.isActive },
      after: { isActive },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return item;
  }
}
