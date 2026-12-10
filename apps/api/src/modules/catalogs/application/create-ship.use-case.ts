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
  prepareShip,
  rethrowShipDuplicate,
  shipSnapshot,
  type ShipRuleDeps,
} from './ship-support.js';
import { attachGallery, type ShipView } from './ship-view.js';

/** HU-CRU-02 · criterios 1 a 3: crea el barco con su galería. Las categorías se agregan después. */
@Injectable()
export class CreateShipUseCase {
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

  async execute(input: ShipData, actor: ActorContext): Promise<ShipView> {
    const data = await prepareShip(this.deps(), input, new Date());
    const ship = await this.ships.create(data).catch(rethrowShipDuplicate);
    await this.audit.record({
      userId: actor.actorId,
      action: 'ship.create',
      entity: 'ships',
      entityId: ship.id,
      after: shipSnapshot(ship),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return attachGallery(this.media, ship);
  }
}
