import { Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import {
  CRUISE_LINE_REPOSITORY,
  type CruiseLineData,
  type CruiseLineRepository,
} from '../domain/cruise-line.js';
import {
  cruiseLineSnapshot,
  prepareCruiseLine,
  rethrowCruiseLineDuplicate,
} from './cruise-line-support.js';
import { attachLogo, type CruiseLineView } from './cruise-line-view.js';

/** HU-CRU-01 · criterios 1 y 2: crea la naviera, activa, con su logo. */
@Injectable()
export class CreateCruiseLineUseCase {
  constructor(
    @Inject(CRUISE_LINE_REPOSITORY) private readonly lines: CruiseLineRepository,
    private readonly media: MediaLookupService,
    private readonly audit: AuditService,
  ) {}

  async execute(input: CruiseLineData, actor: ActorContext): Promise<CruiseLineView> {
    const data = await prepareCruiseLine(this.lines, this.media, input);
    const line = await this.lines.create(data).catch(rethrowCruiseLineDuplicate);
    await this.audit.record({
      userId: actor.actorId,
      action: 'cruise_line.create',
      entity: 'cruise_lines',
      entityId: line.id,
      after: cruiseLineSnapshot(line),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return attachLogo(this.media, line);
  }
}
