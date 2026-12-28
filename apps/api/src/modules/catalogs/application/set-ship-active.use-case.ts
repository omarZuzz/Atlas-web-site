import { Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import { SHIP_REPOSITORY, type ShipRepository } from '../domain/ship.js';
import { findShipOrFail } from './ship-support.js';
import { attachGallery, type ShipView } from './ship-view.js';

/** HU-CRU-02: inactivo sale del selector del paquete; los paquetes que ya lo usan no cambian. */
@Injectable()
export class SetShipActiveUseCase {
  constructor(
    @Inject(SHIP_REPOSITORY) private readonly ships: ShipRepository,
    private readonly media: MediaLookupService,
    private readonly audit: AuditService,
  ) {}

  async execute(id: string, isActive: boolean, actor: ActorContext): Promise<ShipView> {
    const before = await findShipOrFail(this.ships, id);
    if (before.isActive === isActive) return attachGallery(this.media, before);
    const ship = await this.ships.setActive(id, isActive);
    await this.audit.record({
      userId: actor.actorId,
      action: isActive ? 'ship.activate' : 'ship.deactivate',
      entity: 'ships',
      entityId: id,
      before: { isActive: before.isActive },
      after: { isActive },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return attachGallery(this.media, ship);
  }
}
