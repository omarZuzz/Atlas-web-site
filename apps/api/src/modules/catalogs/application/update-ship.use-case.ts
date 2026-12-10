import { Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import { CRUISE_LINE_REPOSITORY, type CruiseLineRepository } from '../domain/cruise-line.js';
import {
  PLAIN_TEXT_SANITIZER,
  type PlainTextSanitizer,
} from '../../../shared/text/plain-text-sanitizer.js';
import { SHIP_REPOSITORY, type ShipData, type ShipRepository } from '../domain/ship.js';
import {
  findShipOrFail,
  prepareShip,
  rethrowShipDuplicate,
  shipSnapshot,
  type ShipRuleDeps,
} from './ship-support.js';
import { attachGallery, type ShipView } from './ship-view.js';

/** HU-CRU-02: edita el barco y reemplaza su galería; los paquetes ven los datos nuevos. */
@Injectable()
export class UpdateShipUseCase {
  constructor(
    @Inject(SHIP_REPOSITORY) private readonly ships: ShipRepository,
    @Inject(CRUISE_LINE_REPOSITORY) private readonly lines: CruiseLineRepository,
    @Inject(PLAIN_TEXT_SANITIZER) private readonly sanitizer: PlainTextSanitizer,
    private readonly media: MediaLookupService,
    private readonly audit: AuditService,
  ) {}

  private deps(): ShipRuleDeps {
    return { ships: this.ships, lines: this.lines, media: this.media, sanitizer: this.sanitizer };
  }

  async execute(id: string, input: ShipData, actor: ActorContext): Promise<ShipView> {
    const before = await findShipOrFail(this.ships, id);
    const data = await prepareShip(this.deps(), input, new Date(), before);
    const ship = await this.ships.update(id, data).catch(rethrowShipDuplicate);
    await this.audit.record({
      userId: actor.actorId,
      action: 'ship.update',
      entity: 'ships',
      entityId: id,
      before: shipSnapshot(before),
      after: shipSnapshot(ship),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return attachGallery(this.media, ship);
  }
}
