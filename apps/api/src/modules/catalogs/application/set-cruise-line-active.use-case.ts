import { Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import { CRUISE_LINE_REPOSITORY, type CruiseLineRepository } from '../domain/cruise-line.js';
import { findCruiseLineOrFail } from './cruise-line-support.js';
import { attachLogo, type CruiseLineView } from './cruise-line-view.js';

/** HU-CRU-01 · criterio 4: inactiva sale del selector; sus barcos y paquetes no cambian. */
@Injectable()
export class SetCruiseLineActiveUseCase {
  constructor(
    @Inject(CRUISE_LINE_REPOSITORY) private readonly lines: CruiseLineRepository,
    private readonly media: MediaLookupService,
    private readonly audit: AuditService,
  ) {}

  async execute(id: string, isActive: boolean, actor: ActorContext): Promise<CruiseLineView> {
    const before = await findCruiseLineOrFail(this.lines, id);
    if (before.isActive === isActive) return attachLogo(this.media, before);
    const line = await this.lines.setActive(id, isActive);
    await this.audit.record({
      userId: actor.actorId,
      action: isActive ? 'cruise_line.activate' : 'cruise_line.deactivate',
      entity: 'cruise_lines',
      entityId: id,
      before: { isActive: before.isActive },
      after: { isActive },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return attachLogo(this.media, line);
  }
}
