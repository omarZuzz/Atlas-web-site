import { Inject, Injectable } from '@nestjs/common';
import { AuditService } from '../../audit/application/audit.service.js';
import type { ActorContext } from '../../../shared/http/request-context.js';
import {
  SPECIAL_EVENT_REPOSITORY,
  type SpecialEventRecord,
  type SpecialEventRepository,
} from '../domain/special-event.js';
import {
  eventSnapshot,
  findEventOrFail,
  prepareSpecialEvent,
  rethrowEventDuplicate,
  type SpecialEventInput,
} from './special-event-support.js';

/** HU-CRU-09: edita un evento. Los paquetes que lo tienen lo conservan aunque venza. */
@Injectable()
export class UpdateSpecialEventUseCase {
  constructor(
    @Inject(SPECIAL_EVENT_REPOSITORY) private readonly events: SpecialEventRepository,
    private readonly audit: AuditService,
  ) {}

  async execute(
    id: string,
    input: SpecialEventInput,
    actor: ActorContext,
  ): Promise<SpecialEventRecord> {
    const before = await findEventOrFail(this.events, id);
    const data = await prepareSpecialEvent(this.events, input, id);
    const event = await this.events.update(id, data).catch(rethrowEventDuplicate);
    await this.audit.record({
      userId: actor.actorId,
      action: 'special_event.update',
      entity: 'special_events',
      entityId: id,
      before: eventSnapshot(before),
      after: eventSnapshot(event),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return event;
  }
}
