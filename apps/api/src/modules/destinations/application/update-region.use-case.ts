import { Inject, Injectable } from '@nestjs/common';
import { AuditService } from '../../audit/application/audit.service.js';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { REGION_REPOSITORY, type RegionRecord, type RegionRepository } from '../domain/region.js';
import { GetRegionUseCase } from './get-region.use-case.js';
import { regionSnapshot } from './region-snapshot.js';
import { prepareRegion, rethrowRegionDuplicate, type RegionInput } from './save-region.js';

/** HU-CRU-09: cambia nombre y slug. Los paquetes que la usan no se tocan. */
@Injectable()
export class UpdateRegionUseCase {
  constructor(
    @Inject(REGION_REPOSITORY) private readonly regions: RegionRepository,
    private readonly getRegion: GetRegionUseCase,
    private readonly audit: AuditService,
  ) {}

  async execute(id: string, input: RegionInput, actor: ActorContext): Promise<RegionRecord> {
    const before = await this.getRegion.execute(id);
    const data = await prepareRegion(this.regions, input, id);
    const region = await this.regions.update(id, data).catch(rethrowRegionDuplicate);
    await this.audit.record({
      userId: actor.actorId,
      action: 'region.update',
      entity: 'regions',
      entityId: id,
      before: regionSnapshot(before),
      after: regionSnapshot(region),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return region;
  }
}
