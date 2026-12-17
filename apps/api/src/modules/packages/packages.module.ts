import { Module, type OnModuleInit } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module.js';
import { CatalogUsageRegistry } from '../catalogs/application/catalog-usage.registry.js';
import { CatalogsModule } from '../catalogs/catalogs.module.js';
import { DestinationUsageRegistry } from '../destinations/application/destination-usage.registry.js';
import { DestinationsModule } from '../destinations/destinations.module.js';
import { MediaUsageRegistry } from '../media/application/media-usage.registry.js';
import { MediaModule } from '../media/media.module.js';
import { WebRevalidationModule } from '../../shared/web-revalidation/web-revalidation.module.js';
import { UsersModule } from '../users/users.module.js';
import { RolesModule } from '../roles/roles.module.js';
import {
  GetPackagePublishCheckUseCase,
  PublishPackageUseCase,
  PublishedPackageRefresher,
  SavePackageScheduleUseCase,
} from './application/package-publish.use-cases.js';
import { PLAIN_TEXT_SANITIZER } from '../../shared/text/plain-text-sanitizer.js';
import { SanitizeHtmlPlainTextSanitizer } from '../../shared/text/sanitize-html-plain-text.sanitizer.js';
import { CheckPackageSlugUseCase } from './application/check-package-slug.use-case.js';
import { CreatePackageUseCase } from './application/create-package.use-case.js';
import { GetPackageImportTemplateUseCase } from './application/get-package-import-template.use-case.js';
import { ImportPackagesUseCase } from './application/import-packages.use-case.js';
import { IMPORT_REQUEST_VALIDATOR } from './domain/package-import.js';
import { SPREADSHEET_CODEC } from './domain/spreadsheet.js';
import { XlsxSpreadsheetCodec } from './infrastructure/xlsx-spreadsheet.codec.js';
import { AdminPackageImportController } from './interface/admin-package-import.controller.js';
import { ClassValidatorImportRequestValidator } from './interface/class-validator-import-request.validator.js';
import { DuplicatePackageUseCase } from './application/duplicate-package.use-case.js';
import { ExpirePackagesUseCase } from './application/expire-packages.use-case.js';
import { GetPackageHistoryUseCase } from './application/get-package-history.use-case.js';
import {
  EmptyPackageTrashUseCase,
  PackageStatusChanger,
  PackageTrashPurger,
  PurgePackageTrashUseCase,
  RestorePackageUseCase,
  TrashPackageUseCase,
  UnpublishPackageUseCase,
} from './application/package-lifecycle.use-cases.js';
import { PACKAGE_COMMITMENTS } from './domain/package-commitments.js';
import { NoPackageCommitments } from './infrastructure/no-package-commitments.js';
import { CronPackagesController } from './interface/cron-packages.controller.js';
import { PublicPackagesController } from './interface/public-packages.controller.js';
import { GetPublicPackageFiltersUseCase } from './application/get-public-package-filters.use-case.js';
import { GetPublicPackageUseCase } from './application/get-public-package.use-case.js';
import { ListPublicPackagesUseCase } from './application/list-public-packages.use-case.js';
import { PublicPackageViews } from './application/public-package-views.js';
import { PUBLIC_PACKAGE_REPOSITORY } from './domain/public-package.js';
import { PrismaPublicPackageRepository } from './infrastructure/prisma-public-package.repository.js';
import { SettingsModule } from '../settings/settings.module.js';
import { GetPackageUseCase } from './application/get-package.use-case.js';
import { ListPackagesUseCase } from './application/list-packages.use-case.js';
import { PackagePricingService } from './application/package-pricing.service.js';
import { SavePackageDeparturesUseCase } from './application/save-package-departures.use-case.js';
import { SavePackageFaresUseCase } from './application/save-package-fares.use-case.js';
import { SavePackageGeneralUseCase } from './application/save-package-general.use-case.js';
import { SavePackageItineraryUseCase } from './application/save-package-itinerary.use-case.js';
import { SavePackageRouteUseCase } from './application/save-package-route.use-case.js';
import { SavePackageTravelUseCase } from './application/save-package-travel.use-case.js';
import {
  GetPackageCruiseLineDefaultsUseCase,
  SavePackageHighlightsUseCase,
  SavePackageInclusionsUseCase,
  SavePackageTermsUseCase,
} from './application/package-content.use-cases.js';
import { PackageBookingLookupService } from './application/package-booking-lookup.service.js';
import { PACKAGE_REPOSITORY } from './domain/package.js';
import { PrismaPackageRepository } from './infrastructure/prisma-package.repository.js';
import { AdminPackagesController } from './interface/admin-packages.controller.js';
import { TransitionPackageStatusUseCase } from './application/transition-package-status.use-case.js';
import { PACKAGE_STATUS_REPOSITORY } from './domain/package-status.repository.js';
import { PrismaPackageStatusRepository } from './infrastructure/prisma-package-status.repository.js';
import { PrismaPackagesCatalogUsageProvider } from './infrastructure/prisma-packages-catalog-usage.provider.js';
import { PrismaPackagesDestinationUsageProvider } from './infrastructure/prisma-packages-destination-usage.provider.js';
import { PrismaPackagesMediaUsageProvider } from './infrastructure/prisma-packages-media-usage.provider.js';

/**
 * Módulo packages. Ver README.md.
 * Módulos 04 a 06: pasos 1 a 7 (HU-CRU-10 a HU-CRU-23). TODO(packages): paso 8.
 */
@Module({
  imports: [
    AuditModule,
    MediaModule,
    CatalogsModule,
    DestinationsModule,
    UsersModule,
    RolesModule,
    WebRevalidationModule,
    SettingsModule,
  ],
  controllers: [
    AdminPackageImportController,
    AdminPackagesController,
    CronPackagesController,
    PublicPackagesController,
  ],
  providers: [
    PublishedPackageRefresher,
    SavePackageScheduleUseCase,
    GetPackagePublishCheckUseCase,
    PublishPackageUseCase,
    TransitionPackageStatusUseCase,
    ListPackagesUseCase,
    CheckPackageSlugUseCase,
    CreatePackageUseCase,
    DuplicatePackageUseCase,
    ExpirePackagesUseCase,
    PackageStatusChanger,
    UnpublishPackageUseCase,
    TrashPackageUseCase,
    RestorePackageUseCase,
    PackageTrashPurger,
    EmptyPackageTrashUseCase,
    PurgePackageTrashUseCase,
    GetPackageHistoryUseCase,
    { provide: PACKAGE_COMMITMENTS, useClass: NoPackageCommitments },
    GetPackageUseCase,
    SavePackageGeneralUseCase,
    SavePackageDeparturesUseCase,
    SavePackageFaresUseCase,
    PackagePricingService,
    SavePackageItineraryUseCase,
    SavePackageTravelUseCase,
    SavePackageRouteUseCase,
    GetPackageCruiseLineDefaultsUseCase,
    SavePackageInclusionsUseCase,
    SavePackageHighlightsUseCase,
    SavePackageTermsUseCase,
    { provide: PACKAGE_REPOSITORY, useClass: PrismaPackageRepository },
    // HU-CRU-54 · Importar desde Excel (D-87)
    GetPackageImportTemplateUseCase,
    ImportPackagesUseCase,
    { provide: SPREADSHEET_CODEC, useClass: XlsxSpreadsheetCodec },
    { provide: IMPORT_REQUEST_VALIDATOR, useClass: ClassValidatorImportRequestValidator },
    // Sitio público (D-77)
    PublicPackageViews,
    ListPublicPackagesUseCase,
    GetPublicPackageFiltersUseCase,
    GetPublicPackageUseCase,
    PackageBookingLookupService,
    { provide: PUBLIC_PACKAGE_REPOSITORY, useClass: PrismaPublicPackageRepository },
    { provide: PLAIN_TEXT_SANITIZER, useClass: SanitizeHtmlPlainTextSanitizer },
    { provide: PACKAGE_STATUS_REPOSITORY, useClass: PrismaPackageStatusRepository },
    PrismaPackagesMediaUsageProvider,
    PrismaPackagesDestinationUsageProvider,
    PrismaPackagesCatalogUsageProvider,
  ],
  /** Precios para las tareas programadas (HU-CRU-31) y la salida a pre-reservar para bookings (D-93). */
  exports: [PackagePricingService, PackageBookingLookupService],
})
export class PackagesModule implements OnModuleInit {
  constructor(
    private readonly mediaUsages: MediaUsageRegistry,
    private readonly packagesMediaUsage: PrismaPackagesMediaUsageProvider,
    private readonly destinationUsages: DestinationUsageRegistry,
    private readonly packagesDestinationUsage: PrismaPackagesDestinationUsageProvider,
    private readonly catalogUsages: CatalogUsageRegistry,
    private readonly packagesCatalogUsage: PrismaPackagesCatalogUsageProvider,
  ) {}

  /**
   * HU-CRU-50 · criterio 5 y HU-CRU-09 · criterio 1: los catálogos no eliminan lo que usan los
   * paquetes.
   */
  onModuleInit(): void {
    this.mediaUsages.register(this.packagesMediaUsage);
    this.destinationUsages.register(this.packagesDestinationUsage);
    this.catalogUsages.register(this.packagesCatalogUsage);
  }
}
