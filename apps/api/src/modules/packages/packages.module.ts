import { Module, type OnModuleInit } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module.js';
import { MediaUsageRegistry } from '../media/application/media-usage.registry.js';
import { MediaModule } from '../media/media.module.js';
import { TransitionPackageStatusUseCase } from './application/transition-package-status.use-case.js';
import { PACKAGE_STATUS_REPOSITORY } from './domain/package-status.repository.js';
import { WEB_REVALIDATOR } from './domain/web-revalidator.js';
import { HttpWebRevalidator } from './infrastructure/http-web-revalidator.js';
import { PrismaPackageStatusRepository } from './infrastructure/prisma-package-status.repository.js';
import { PrismaPackagesMediaUsageProvider } from './infrastructure/prisma-packages-media-usage.provider.js';

/**
 * Módulo packages. Ver README.md.
 * TODO(packages): controllers y casos de uso de las historias de los módulos 04 a 08.
 */
@Module({
  imports: [AuditModule, MediaModule],
  controllers: [],
  providers: [
    TransitionPackageStatusUseCase,
    { provide: PACKAGE_STATUS_REPOSITORY, useClass: PrismaPackageStatusRepository },
    { provide: WEB_REVALIDATOR, useClass: HttpWebRevalidator },
    PrismaPackagesMediaUsageProvider,
  ],
  exports: [],
})
export class PackagesModule implements OnModuleInit {
  constructor(
    private readonly mediaUsages: MediaUsageRegistry,
    private readonly packagesMediaUsage: PrismaPackagesMediaUsageProvider,
  ) {}

  /** HU-CRU-50 · criterio 5: `media` no elimina un archivo que usen los paquetes. */
  onModuleInit(): void {
    this.mediaUsages.register(this.packagesMediaUsage);
  }
}
