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
  prepareSpecialEvent,
  rethrowEventDuplicate,
  type SpecialEventInput,
} from './special-event-support.js';

/** HU-CRU-09: crea un evento especial con su vigencia opcional. */
@Injectable()
export class CreateSpecialEventUseCase {
  constructor(
    @Inject(SPECIAL_EVENT_REPOSITORY) private readonly events: SpecialEventRepository,
    private readonly audit: AuditService,
  ) {}

  async execute(input: SpecialEventInput, actor: ActorContext): Promise<SpecialEventRecord> {
    const data = await prepareSpecialEvent(this.events, input);
    const event = await this.events.create(data).catch(rethrowEventDuplicate);
    await this.audit.record({
      userId: actor.actorId,
      action: 'special_event.create',
      entity: 'special_events',
      entityId: event.id,
      after: eventSnapshot(event),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return event;
  }
}
