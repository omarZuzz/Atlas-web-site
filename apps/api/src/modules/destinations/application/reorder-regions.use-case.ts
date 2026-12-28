import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { AuditService } from '../../audit/application/audit.service.js';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { REGION_REPOSITORY, type RegionRepository } from '../domain/region.js';
import { REGION_MESSAGES } from './destination-messages.js';

/** HU-CRU-09: orden por arrastre. Recibe todas las regiones en el orden nuevo. */
@Injectable()
export class ReorderRegionsUseCase {
  constructor(
    @Inject(REGION_REPOSITORY) private readonly regions: RegionRepository,
    private readonly audit: AuditService,
  ) {}

  async execute(ids: readonly string[], actor: ActorContext): Promise<void> {
    const current = await this.regions.listIds();
    const sameSet =
      ids.length === current.length &&
      new Set(ids).size === ids.length &&
      ids.every((id) => current.includes(id));
    if (!sameSet) throw new BadRequestException(REGION_MESSAGES.orderMismatch);
    await this.regions.reorder(ids);
    await this.audit.record({
      userId: actor.actorId,
      action: 'region.reorder',
      entity: 'regions',
      after: { order: [...ids] },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
  }
}
