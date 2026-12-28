import { Inject, Injectable } from '@nestjs/common';
import { AuditService } from '../../audit/application/audit.service.js';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { REGION_REPOSITORY, type RegionRecord, type RegionRepository } from '../domain/region.js';
import { GetRegionUseCase } from './get-region.use-case.js';

/** HU-CRU-09: activar o desactivar. Una inactiva sale del selector; los paquetes la conservan. */
@Injectable()
export class SetRegionActiveUseCase {
  constructor(
    @Inject(REGION_REPOSITORY) private readonly regions: RegionRepository,
    private readonly getRegion: GetRegionUseCase,
    private readonly audit: AuditService,
  ) {}

  async execute(id: string, isActive: boolean, actor: ActorContext): Promise<RegionRecord> {
    const before = await this.getRegion.execute(id);
    if (before.isActive === isActive) return before;
    const region = await this.regions.setActive(id, isActive);
    await this.audit.record({
      userId: actor.actorId,
      action: isActive ? 'region.activate' : 'region.deactivate',
      entity: 'regions',
      entityId: id,
      before: { isActive: before.isActive },
      after: { isActive },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return region;
  }
}
