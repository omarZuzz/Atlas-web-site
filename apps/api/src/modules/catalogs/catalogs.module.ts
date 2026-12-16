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
import { ListPortsUseCase } from './application/list-ports.use-case.js';
import { SuggestPortsUseCase } from './application/suggest-ports.use-case.js';
import { GetPortUseCase } from './application/get-port.use-case.js';
import { CreatePortUseCase } from './application/create-port.use-case.js';
import { UpdatePortUseCase } from './application/update-port.use-case.js';
import { SetPortActiveUseCase } from './application/set-port-active.use-case.js';
import { DeletePortUseCase } from './application/delete-port.use-case.js';
import { PORT_REPOSITORY } from './domain/port.js';
import { HIGHLIGHT_CARD_REPOSITORY } from './domain/highlight-card.js';
import { HighlightCardsService } from './application/highlight-cards.service.js';
import {
  CreateHighlightCardUseCase,
  GetHighlightCardUseCase,
  ListHighlightLibraryUseCase,
  UpdateHighlightCardUseCase,
} from './application/highlight-cards.use-cases.js';
import { AdminHighlightCardsController } from './interface/admin-highlight-cards.controller.js';
import { PrismaHighlightCardRepository } from './infrastructure/prisma-highlight-card.repository.js';
import { PrismaPortRepository } from './infrastructure/prisma-port.repository.js';
import { AdminPortsController } from './interface/admin-ports.controller.js';
import { ListInclusionItemsUseCase } from './application/list-inclusion-items.use-case.js';
import { ListInclusionItemOptionsUseCase } from './application/list-inclusion-item-options.use-case.js';
import { GetInclusionItemUseCase } from './application/get-inclusion-item.use-case.js';
import { CreateInclusionItemUseCase } from './application/create-inclusion-item.use-case.js';
import { QuickCreateInclusionItemUseCase } from './application/quick-create-inclusion-item.use-case.js';
import { UpdateInclusionItemUseCase } from './application/update-inclusion-item.use-case.js';
import { SetInclusionItemActiveUseCase } from './application/set-inclusion-item-active.use-case.js';
import { DeleteInclusionItemUseCase } from './application/delete-inclusion-item.use-case.js';
import { ListCruiseLineInclusionsUseCase } from './application/list-cruise-line-inclusions.use-case.js';
import { SaveCruiseLineInclusionsUseCase } from './application/save-cruise-line-inclusions.use-case.js';
import {
  CRUISE_LINE_INCLUSION_REPOSITORY,
  INCLUSION_ITEM_REPOSITORY,
} from './domain/inclusion-item.js';
import {
  PrismaCruiseLineInclusionRepository,
  PrismaInclusionItemRepository,
} from './infrastructure/prisma-inclusion-item.repository.js';
import { AdminCruiseLineInclusionsController } from './interface/admin-cruise-line-inclusions.controller.js';
import { AdminInclusionItemsController } from './interface/admin-inclusion-items.controller.js';
import { CatalogUsageRegistry } from './application/catalog-usage.registry.js';
import { CatalogImportService } from './application/catalog-import.service.js';
import { CatalogLookupService } from './application/catalog-lookup.service.js';
import { GetShipPreviewUseCase } from './application/get-ship-preview.use-case.js';
import { ConditionTemplatesService } from './application/condition-templates.service.js';
import { GetGeneralConditionTemplateUseCase } from './application/get-general-condition-template.use-case.js';
import { SaveGeneralConditionTemplateUseCase } from './application/save-general-condition-template.use-case.js';
import { CONDITION_TEMPLATE_REPOSITORY } from './domain/condition-template.js';
import { PrismaConditionTemplateRepository } from './infrastructure/prisma-condition-template.repository.js';
import { AdminConditionTemplateController } from './interface/admin-condition-template.controller.js';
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
import { PLAIN_TEXT_SANITIZER } from '../../shared/text/plain-text-sanitizer.js';
import { SHIP_REPOSITORY } from './domain/ship.js';
import { PrismaShipRepository } from './infrastructure/prisma-ship.repository.js';
import { SanitizeHtmlPlainTextSanitizer } from '../../shared/text/sanitize-html-plain-text.sanitizer.js';
import { AdminShipsController } from './interface/admin-ships.controller.js';
/**
 * Módulo catalogs (EP-CRU-01). Ver README.md.
 * Exporta `CatalogUsageRegistry` para que `packages` informe qué catálogos usa, y
 * `ConditionTemplatesService` para precargar la plantilla general en el paquete (D-44) y
 * `CatalogLookupService` para leer barcos, puertos, políticas e ítems desde `packages`, y
 * `HighlightCardsService` para las tarjetas de "Lo mejor del viaje" (HU-CRU-20).
 */
@Module({
  imports: [AuditModule, MediaModule],
  controllers: [
    AdminCruiseLinesController,
    AdminCancellationPoliciesController,
    AdminShipsController,
    AdminCabinCategoriesController,
    AdminPortsController,
    AdminInclusionItemsController,
    AdminCruiseLineInclusionsController,
    AdminConditionTemplateController,
    AdminHighlightCardsController,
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
    ListPortsUseCase,
    SuggestPortsUseCase,
    GetPortUseCase,
    CreatePortUseCase,
    UpdatePortUseCase,
    SetPortActiveUseCase,
    DeletePortUseCase,
    ListInclusionItemsUseCase,
    ListInclusionItemOptionsUseCase,
    GetInclusionItemUseCase,
    CreateInclusionItemUseCase,
    QuickCreateInclusionItemUseCase,
    UpdateInclusionItemUseCase,
    SetInclusionItemActiveUseCase,
    DeleteInclusionItemUseCase,
    ListCruiseLineInclusionsUseCase,
    SaveCruiseLineInclusionsUseCase,
    GetGeneralConditionTemplateUseCase,
    SaveGeneralConditionTemplateUseCase,
    ConditionTemplatesService,
    CatalogLookupService,
    CatalogImportService,
    GetShipPreviewUseCase,
    ListHighlightLibraryUseCase,
    GetHighlightCardUseCase,
    CreateHighlightCardUseCase,
    UpdateHighlightCardUseCase,
    HighlightCardsService,
    { provide: CRUISE_LINE_REPOSITORY, useClass: PrismaCruiseLineRepository },
    { provide: CANCELLATION_POLICY_REPOSITORY, useClass: PrismaCancellationPolicyRepository },
    { provide: SHIP_REPOSITORY, useClass: PrismaShipRepository },
    { provide: CABIN_CATEGORY_REPOSITORY, useClass: PrismaCabinCategoryRepository },
    { provide: PORT_REPOSITORY, useClass: PrismaPortRepository },
    { provide: INCLUSION_ITEM_REPOSITORY, useClass: PrismaInclusionItemRepository },
    { provide: CRUISE_LINE_INCLUSION_REPOSITORY, useClass: PrismaCruiseLineInclusionRepository },
    { provide: CONDITION_TEMPLATE_REPOSITORY, useClass: PrismaConditionTemplateRepository },
    { provide: HIGHLIGHT_CARD_REPOSITORY, useClass: PrismaHighlightCardRepository },
    { provide: PLAIN_TEXT_SANITIZER, useClass: SanitizeHtmlPlainTextSanitizer },
  ],
  exports: [
    CatalogImportService,
    CatalogUsageRegistry,
    ConditionTemplatesService,
    CatalogLookupService,
    HighlightCardsService,
  ],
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
