import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { AuditService } from '../../audit/application/audit.service.js';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { ReferencedEntryError } from '../../../shared/persistence/persistence-errors.js';
import { SPECIAL_EVENT_REPOSITORY, type SpecialEventRepository } from '../domain/special-event.js';
import { SPECIAL_EVENT_MESSAGES } from './destination-messages.js';
import { DestinationUsageRegistry } from './destination-usage.registry.js';
import { eventSnapshot, findEventOrFail } from './special-event-support.js';

/**
 * Un evento usado por paquetes no se elimina, solo se desactiva. La llave foránea es SET NULL
 * (la base no lo impediría): la regla vive aquí, con el proveedor de uso de `packages`.
 */
@Injectable()
export class DeleteSpecialEventUseCase {
  constructor(
    @Inject(SPECIAL_EVENT_REPOSITORY) private readonly events: SpecialEventRepository,
    private readonly usages: DestinationUsageRegistry,
    private readonly audit: AuditService,
  ) {}

  async execute(id: string, actor: ActorContext): Promise<void> {
    const event = await findEventOrFail(this.events, id);
    const used = await this.usages.count('special_event', id);
    if (used > 0) throw new ConflictException(SPECIAL_EVENT_MESSAGES.inUse(used));
    await this.events.delete(id).catch((error: unknown) => {
      if (error instanceof ReferencedEntryError) {
        throw new ConflictException(SPECIAL_EVENT_MESSAGES.inUseUnknown);
      }
      throw error;
    });
    await this.audit.record({
      userId: actor.actorId,
      action: 'special_event.delete',
      entity: 'special_events',
      entityId: id,
      before: eventSnapshot(event),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
  }
}
