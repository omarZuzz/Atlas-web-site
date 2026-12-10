import { Module, type OnModuleInit } from '@nestjs/common';
import { MediaUsageRegistry } from '../media/application/media-usage.registry.js';
import { MediaModule } from '../media/media.module.js';
import { PrismaCatalogsMediaUsageProvider } from './infrastructure/prisma-catalogs-media-usage.provider.js';

/**
 * Módulo catalogs. Ver README.md.
 * TODO(catalogs): registrar controllers, casos de uso y repositorios al implementar sus historias.
 */
@Module({
  imports: [MediaModule],
  controllers: [],
  providers: [PrismaCatalogsMediaUsageProvider],
  exports: [],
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
