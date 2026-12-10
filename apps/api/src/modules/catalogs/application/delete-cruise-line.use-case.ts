import { ConflictException, Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { ReferencedEntryError } from '../../../shared/persistence/persistence-errors.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { CRUISE_LINE_REPOSITORY, type CruiseLineRepository } from '../domain/cruise-line.js';
import { CRUISE_LINE_MESSAGES } from './catalog-messages.js';
import { cruiseLineSnapshot, findCruiseLineOrFail } from './cruise-line-support.js';

/**
 * HU-CRU-01 · criterio 3: una naviera con barcos no se elimina, solo se desactiva. Los paquetes
 * usan la naviera a través de sus barcos, así que basta con contar barcos (tabla propia).
 * Sus políticas de cancelación se borran con ella (llave CASCADE).
 */
@Injectable()
export class DeleteCruiseLineUseCase {
  constructor(
    @Inject(CRUISE_LINE_REPOSITORY) private readonly lines: CruiseLineRepository,
    private readonly audit: AuditService,
  ) {}

  async execute(id: string, actor: ActorContext): Promise<void> {
    const line = await findCruiseLineOrFail(this.lines, id);
    if (line.shipCount > 0)
      throw new ConflictException(CRUISE_LINE_MESSAGES.hasShips(line.shipCount));
    await this.lines.delete(id).catch((error: unknown) => {
      if (error instanceof ReferencedEntryError) {
        throw new ConflictException(CRUISE_LINE_MESSAGES.inUseUnknown);
      }
      throw error;
    });
    await this.audit.record({
      userId: actor.actorId,
      action: 'cruise_line.delete',
      entity: 'cruise_lines',
      entityId: id,
      before: cruiseLineSnapshot(line),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
  }
}
