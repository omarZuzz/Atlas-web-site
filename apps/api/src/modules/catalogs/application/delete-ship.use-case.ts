import { ConflictException, Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { ReferencedEntryError } from '../../../shared/persistence/persistence-errors.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { SHIP_REPOSITORY, type ShipRepository } from '../domain/ship.js';
import { SHIP_MESSAGES } from './catalog-messages.js';
import { CatalogUsageRegistry } from './catalog-usage.registry.js';
import { findShipOrFail, shipSnapshot } from './ship-support.js';

/**
 * Un barco que usan paquetes no se elimina, solo se desactiva (D-32). Su galería y sus
 * categorías se borran con él (llaves CASCADE); la llave RESTRICT de `packages` es la última barrera.
 */
@Injectable()
export class DeleteShipUseCase {
  constructor(
    @Inject(SHIP_REPOSITORY) private readonly ships: ShipRepository,
    private readonly usages: CatalogUsageRegistry,
    private readonly audit: AuditService,
  ) {}

  async execute(id: string, actor: ActorContext): Promise<void> {
    const ship = await findShipOrFail(this.ships, id);
    const used = await this.usages.count('ship', id);
    if (used > 0) throw new ConflictException(SHIP_MESSAGES.inUse(used));
    await this.ships.delete(id).catch((error: unknown) => {
      if (error instanceof ReferencedEntryError) {
        throw new ConflictException(SHIP_MESSAGES.inUseUnknown);
      }
      throw error;
    });
    await this.audit.record({
      userId: actor.actorId,
      action: 'ship.delete',
      entity: 'ships',
      entityId: id,
      before: shipSnapshot(ship),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
  }
}
