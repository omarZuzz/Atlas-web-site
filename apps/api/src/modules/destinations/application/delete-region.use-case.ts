import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { AuditService } from '../../audit/application/audit.service.js';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { ReferencedEntryError } from '../../../shared/persistence/persistence-errors.js';
import { REGION_REPOSITORY, type RegionRepository } from '../domain/region.js';
import { REGION_MESSAGES } from './destination-messages.js';
import { DestinationUsageRegistry } from './destination-usage.registry.js';
import { GetRegionUseCase } from './get-region.use-case.js';
import { regionSnapshot } from './region-snapshot.js';

/** HU-CRU-09 · criterio 1: una región usada por paquetes no se elimina, solo se desactiva. */
@Injectable()
export class DeleteRegionUseCase {
  constructor(
    @Inject(REGION_REPOSITORY) private readonly regions: RegionRepository,
    private readonly getRegion: GetRegionUseCase,
    private readonly usages: DestinationUsageRegistry,
    private readonly audit: AuditService,
  ) {}

  async execute(id: string, actor: ActorContext): Promise<void> {
    const region = await this.getRegion.execute(id);
    const used = await this.usages.count('region', id);
    if (used > 0) throw new ConflictException(REGION_MESSAGES.inUse(used));
    await this.regions.delete(id).catch((error: unknown) => {
      // Última barrera: la llave foránea RESTRICT de `packages.region_id`.
      if (error instanceof ReferencedEntryError) {
        throw new ConflictException(REGION_MESSAGES.inUseUnknown);
      }
      throw error;
    });
    await this.audit.record({
      userId: actor.actorId,
      action: 'region.delete',
      entity: 'regions',
      entityId: id,
      before: regionSnapshot(region),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
  }
}
