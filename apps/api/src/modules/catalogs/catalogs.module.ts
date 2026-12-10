import { Module, type OnModuleInit } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module.js';
import { MediaUsageRegistry } from '../media/application/media-usage.registry.js';
import { MediaModule } from '../media/media.module.js';
import { CreateCabinCategoryUseCase } from './application/create-cabin-category.use-case.js';
import { DeleteCabinCategoryUseCase } from './application/delete-cabin-category.use-case.js';
import { ListCabinCategoriesUseCase } from './application/list-cabin-categories.use-case.js';
import { ReorderCabinCategoriesUseCase } from './application/reorder-cabin-categories.use-case.js';
import { SetCabinCategoryActiveUseCase } from './application/set-cabin-category-active.use-case.js';
import { UpdateCabinCategoryUseCase } from './application/update-cabin-category.use-case.js';
import { CABIN_CATEGORY_REPOSITORY } from './domain/cabin-category.js';
import { PrismaCabinCategoryRepository } from './infrastructure/prisma-cabin-category.repository.js';
import { AdminCabinCategoriesController } from './interface/admin-cabin-categories.controller.js';
import { CatalogUsageRegistry } from './application/catalog-usage.registry.js';
import { CreateCancellationPolicyUseCase } from './application/create-cancellation-policy.use-case.js';
import { CreateCruiseLineUseCase } from './application/create-cruise-line.use-case.js';
import { DeleteCancellationPolicyUseCase } from './application/delete-cancellation-policy.use-case.js';
import { DeleteCruiseLineUseCase } from './application/delete-cruise-line.use-case.js';
import { GetCruiseLineUseCase } from './application/get-cruise-line.use-case.js';
import { ListCancellationPoliciesUseCase } from './application/list-cancellation-policies.use-case.js';
import { ListCruiseLineOptionsUseCase } from './application/list-cruise-line-options.use-case.js';
import { ListCruiseLinesUseCase } from './application/list-cruise-lines.use-case.js';
import { SetCruiseLineActiveUseCase } from './application/set-cruise-line-active.use-case.js';
import { UpdateCancellationPolicyUseCase } from './application/update-cancellation-policy.use-case.js';
import { UpdateCruiseLineUseCase } from './application/update-cruise-line.use-case.js';
import { CANCELLATION_POLICY_REPOSITORY } from './domain/cancellation-policy.js';
import { CRUISE_LINE_REPOSITORY } from './domain/cruise-line.js';
import { PrismaCancellationPolicyRepository } from './infrastructure/prisma-cancellation-policy.repository.js';
import { PrismaCatalogsMediaUsageProvider } from './infrastructure/prisma-catalogs-media-usage.provider.js';
import { PrismaCruiseLineRepository } from './infrastructure/prisma-cruise-line.repository.js';
import { AdminCancellationPoliciesController } from './interface/admin-cancellation-policies.controller.js';
import { AdminCruiseLinesController } from './interface/admin-cruise-lines.controller.js';

import { CreateShipUseCase } from './application/create-ship.use-case.js';
import { DeleteShipUseCase } from './application/delete-ship.use-case.js';
import { GetShipUseCase } from './application/get-ship.use-case.js';
import { ListShipOptionsUseCase } from './application/list-ship-options.use-case.js';
import { ListShipsUseCase } from './application/list-ships.use-case.js';
import { SetShipActiveUseCase } from './application/set-ship-active.use-case.js';
import { UpdateShipUseCase } from './application/update-ship.use-case.js';
import { PLAIN_TEXT_SANITIZER, SHIP_REPOSITORY } from './domain/ship.js';
import { PrismaShipRepository } from './infrastructure/prisma-ship.repository.js';
import { SanitizeHtmlPlainTextSanitizer } from './infrastructure/sanitize-html-plain-text.sanitizer.js';
import { AdminShipsController } from './interface/admin-ships.controller.js';
/**
 * Módulo catalogs (EP-CRU-01). Ver README.md.
 * Exporta `CatalogUsageRegistry` para que `packages` informe qué barcos, categorías y políticas usa.
 */
@Module({
  imports: [AuditModule, MediaModule],
  controllers: [
    AdminCruiseLinesController,
    AdminCancellationPoliciesController,
    AdminShipsController,
    AdminCabinCategoriesController,
  ],
  providers: [
    CatalogUsageRegistry,
    PrismaCatalogsMediaUsageProvider,
    ListCruiseLinesUseCase,
    ListCruiseLineOptionsUseCase,
    GetCruiseLineUseCase,
    CreateCruiseLineUseCase,
    UpdateCruiseLineUseCase,
    SetCruiseLineActiveUseCase,
    DeleteCruiseLineUseCase,
    ListCancellationPoliciesUseCase,
    CreateCancellationPolicyUseCase,
    UpdateCancellationPolicyUseCase,
    DeleteCancellationPolicyUseCase,
    ListShipsUseCase,
    ListShipOptionsUseCase,
    GetShipUseCase,
    CreateShipUseCase,
    UpdateShipUseCase,
    SetShipActiveUseCase,
    DeleteShipUseCase,
    CreateCabinCategoryUseCase,
    DeleteCabinCategoryUseCase,
    ListCabinCategoriesUseCase,
    ReorderCabinCategoriesUseCase,
    SetCabinCategoryActiveUseCase,
    UpdateCabinCategoryUseCase,
    { provide: CRUISE_LINE_REPOSITORY, useClass: PrismaCruiseLineRepository },
    { provide: CANCELLATION_POLICY_REPOSITORY, useClass: PrismaCancellationPolicyRepository },
    { provide: SHIP_REPOSITORY, useClass: PrismaShipRepository },
    { provide: CABIN_CATEGORY_REPOSITORY, useClass: PrismaCabinCategoryRepository },
    { provide: PLAIN_TEXT_SANITIZER, useClass: SanitizeHtmlPlainTextSanitizer },
  ],
  exports: [CatalogUsageRegistry],
})
export class CatalogsModule implements OnModuleInit {
  constructor(
    private readonly mediaUsages: MediaUsageRegistry,
    private readonly catalogsMediaUsage: PrismaCatalogsMediaUsageProvider,
  ) {}

  /** HU-CRU-50 · criterio 5: `media` no elimina un archivo que usen los catálogos. */
  onModuleInit(): void {
    this.mediaUsages.register(this.catalogsMediaUsage);
  }
}
