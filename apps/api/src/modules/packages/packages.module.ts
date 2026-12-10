import { Module, type OnModuleInit } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module.js';
import { CatalogUsageRegistry } from '../catalogs/application/catalog-usage.registry.js';
import { CatalogsModule } from '../catalogs/catalogs.module.js';
import { DestinationUsageRegistry } from '../destinations/application/destination-usage.registry.js';
import { DestinationsModule } from '../destinations/destinations.module.js';
import { MediaUsageRegistry } from '../media/application/media-usage.registry.js';
import { MediaModule } from '../media/media.module.js';
import { WebRevalidationModule } from '../../shared/web-revalidation/web-revalidation.module.js';
import { TransitionPackageStatusUseCase } from './application/transition-package-status.use-case.js';
import { PACKAGE_STATUS_REPOSITORY } from './domain/package-status.repository.js';
import { PrismaPackageStatusRepository } from './infrastructure/prisma-package-status.repository.js';
import { PrismaPackagesCatalogUsageProvider } from './infrastructure/prisma-packages-catalog-usage.provider.js';
import { PrismaPackagesDestinationUsageProvider } from './infrastructure/prisma-packages-destination-usage.provider.js';
import { PrismaPackagesMediaUsageProvider } from './infrastructure/prisma-packages-media-usage.provider.js';

/**
 * Módulo packages. Ver README.md.
 * TODO(packages): controllers y casos de uso de las historias de los módulos 04 a 08.
 */
@Module({
  imports: [AuditModule, MediaModule, CatalogsModule, DestinationsModule, WebRevalidationModule],
  controllers: [],
  providers: [
    TransitionPackageStatusUseCase,
    { provide: PACKAGE_STATUS_REPOSITORY, useClass: PrismaPackageStatusRepository },
    PrismaPackagesMediaUsageProvider,
    PrismaPackagesDestinationUsageProvider,
    PrismaPackagesCatalogUsageProvider,
  ],
  exports: [],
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
