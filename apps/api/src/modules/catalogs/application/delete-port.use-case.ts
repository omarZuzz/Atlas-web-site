import { ConflictException, Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { ReferencedEntryError } from '../../../shared/persistence/persistence-errors.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { PORT_REPOSITORY, type PortRepository } from '../domain/port.js';
import { PORT_MESSAGES } from './catalog-messages.js';
import { CatalogUsageRegistry } from './catalog-usage.registry.js';
import { findPortOrFail, portSnapshot } from './port-support.js';

/** HU-CRU-04 · criterio 3: usado como puerto de salida o en itinerarios, solo se desactiva. */
@Injectable()
export class DeletePortUseCase {
  constructor(
    @Inject(PORT_REPOSITORY) private readonly ports: PortRepository,
    private readonly usages: CatalogUsageRegistry,
    private readonly audit: AuditService,
  ) {}

  async execute(id: string, actor: ActorContext): Promise<void> {
    const port = await findPortOrFail(this.ports, id);
    const used = await this.usages.count('port', id);
    if (used > 0) throw new ConflictException(PORT_MESSAGES.inUse(used));
    await this.ports.delete(id).catch((error: unknown) => {
      if (error instanceof ReferencedEntryError) {
        throw new ConflictException(PORT_MESSAGES.inUseUnknown);
      }
      throw error;
    });
    await this.audit.record({
      userId: actor.actorId,
      action: 'port.delete',
      entity: 'ports',
      entityId: id,
      before: portSnapshot(port),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
  }
}
