import { Inject, Injectable } from '@nestjs/common';
import { AuditService } from '../../audit/application/audit.service.js';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { REGION_REPOSITORY, type RegionRecord, type RegionRepository } from '../domain/region.js';
import { regionSnapshot } from './region-snapshot.js';
import { prepareRegion, rethrowRegionDuplicate, type RegionInput } from './save-region.js';

/** HU-CRU-09: crea una región al final del orden. */
@Injectable()
export class CreateRegionUseCase {
  constructor(
    @Inject(REGION_REPOSITORY) private readonly regions: RegionRepository,
    private readonly audit: AuditService,
  ) {}

  async execute(input: RegionInput, actor: ActorContext): Promise<RegionRecord> {
    const data = await prepareRegion(this.regions, input);
    const sortOrder = await this.regions.nextSortOrder();
    const region = await this.regions.create({ ...data, sortOrder }).catch(rethrowRegionDuplicate);
    await this.audit.record({
      userId: actor.actorId,
      action: 'region.create',
      entity: 'regions',
      entityId: region.id,
      after: regionSnapshot(region),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return region;
  }
}
