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
  findCruiseLineOrFail,
  prepareCruiseLine,
  rethrowCruiseLineDuplicate,
} from './cruise-line-support.js';
import { attachLogo, type CruiseLineView } from './cruise-line-view.js';

/** HU-CRU-01: edita la naviera; sus barcos y paquetes ven los datos nuevos. */
@Injectable()
export class UpdateCruiseLineUseCase {
  constructor(
    @Inject(CRUISE_LINE_REPOSITORY) private readonly lines: CruiseLineRepository,
    private readonly media: MediaLookupService,
    private readonly audit: AuditService,
  ) {}

  async execute(id: string, input: CruiseLineData, actor: ActorContext): Promise<CruiseLineView> {
    const before = await findCruiseLineOrFail(this.lines, id);
    const data = await prepareCruiseLine(this.lines, this.media, input, id);
    const line = await this.lines.update(id, data).catch(rethrowCruiseLineDuplicate);
    await this.audit.record({
      userId: actor.actorId,
      action: 'cruise_line.update',
      entity: 'cruise_lines',
      entityId: id,
      before: cruiseLineSnapshot(before),
      after: cruiseLineSnapshot(line),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return attachLogo(this.media, line);
  }
}
