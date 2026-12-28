import { Module } from '@nestjs/common';
import { DestinationLookupService } from './application/destination-lookup.service.js';
import { AuditModule } from '../audit/audit.module.js';
import { CreateRegionUseCase } from './application/create-region.use-case.js';
import { CreateSpecialEventUseCase } from './application/create-special-event.use-case.js';
import { DeleteRegionUseCase } from './application/delete-region.use-case.js';
import { DeleteSpecialEventUseCase } from './application/delete-special-event.use-case.js';
import { DestinationUsageRegistry } from './application/destination-usage.registry.js';
import { GetRegionUseCase } from './application/get-region.use-case.js';
import { GetSpecialEventUseCase } from './application/get-special-event.use-case.js';
import { ListRegionOptionsUseCase } from './application/list-region-options.use-case.js';
import { ListRegionsUseCase } from './application/list-regions.use-case.js';
import { ListSpecialEventOptionsUseCase } from './application/list-special-event-options.use-case.js';
import { ListSpecialEventsUseCase } from './application/list-special-events.use-case.js';
import { ReorderRegionsUseCase } from './application/reorder-regions.use-case.js';
import { SetRegionActiveUseCase } from './application/set-region-active.use-case.js';
import { SetSpecialEventActiveUseCase } from './application/set-special-event-active.use-case.js';
import { UpdateRegionUseCase } from './application/update-region.use-case.js';
import { UpdateSpecialEventUseCase } from './application/update-special-event.use-case.js';
import { REGION_REPOSITORY } from './domain/region.js';
import { SPECIAL_EVENT_REPOSITORY } from './domain/special-event.js';
import { PrismaRegionRepository } from './infrastructure/prisma-region.repository.js';
import { PrismaSpecialEventRepository } from './infrastructure/prisma-special-event.repository.js';
import { AdminRegionsController } from './interface/admin-regions.controller.js';
import { AdminSpecialEventsController } from './interface/admin-special-events.controller.js';

/**
 * Módulo destinations (HU-CRU-09). Ver README.md.
 * Exporta `DestinationUsageRegistry` para que `packages` informe qué regiones y eventos usa.
 */
@Module({
  imports: [AuditModule],
  controllers: [AdminRegionsController, AdminSpecialEventsController],
  providers: [
    DestinationLookupService,
    DestinationUsageRegistry,
    ListRegionsUseCase,
    ListRegionOptionsUseCase,
    GetRegionUseCase,
    CreateRegionUseCase,
    UpdateRegionUseCase,
    SetRegionActiveUseCase,
    DeleteRegionUseCase,
    ReorderRegionsUseCase,
    ListSpecialEventsUseCase,
    ListSpecialEventOptionsUseCase,
    GetSpecialEventUseCase,
    CreateSpecialEventUseCase,
    UpdateSpecialEventUseCase,
    SetSpecialEventActiveUseCase,
    DeleteSpecialEventUseCase,
    { provide: REGION_REPOSITORY, useClass: PrismaRegionRepository },
    { provide: SPECIAL_EVENT_REPOSITORY, useClass: PrismaSpecialEventRepository },
  ],
  exports: [DestinationUsageRegistry, DestinationLookupService],
})
export class DestinationsModule {}
