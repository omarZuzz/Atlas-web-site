import { Inject, Injectable } from '@nestjs/common';
import { AuditService } from '../../audit/application/audit.service.js';
import type { ActorContext } from '../../../shared/http/request-context.js';
import {
  SPECIAL_EVENT_REPOSITORY,
  type SpecialEventRecord,
  type SpecialEventRepository,
} from '../domain/special-event.js';
import { findEventOrFail } from './special-event-support.js';

/** HU-CRU-09: activar o desactivar un evento. */
@Injectable()
export class SetSpecialEventActiveUseCase {
  constructor(
    @Inject(SPECIAL_EVENT_REPOSITORY) private readonly events: SpecialEventRepository,
    private readonly audit: AuditService,
  ) {}

  async execute(id: string, isActive: boolean, actor: ActorContext): Promise<SpecialEventRecord> {
    const before = await findEventOrFail(this.events, id);
    if (before.isActive === isActive) return before;
    const event = await this.events.setActive(id, isActive);
    await this.audit.record({
      userId: actor.actorId,
      action: isActive ? 'special_event.activate' : 'special_event.deactivate',
      entity: 'special_events',
      entityId: id,
      before: { isActive: before.isActive },
      after: { isActive },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return event;
  }
}
