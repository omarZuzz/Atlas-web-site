import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module.js';
import { DeleteMediaUseCase } from './application/delete-media.use-case.js';
import { GetMediaContentUseCase } from './application/get-media-content.use-case.js';
import { ListMediaUseCase } from './application/list-media.use-case.js';
import { MediaLookupService } from './application/media-lookup.service.js';
import { MediaUsageRegistry } from './application/media-usage.registry.js';
import { UpdateMediaAltTextUseCase } from './application/update-media-alt-text.use-case.js';
import { UploadMediaUseCase } from './application/upload-media.use-case.js';
import { MEDIA_REPOSITORY } from './domain/media-file.js';
import { IMAGE_INSPECTOR, STORAGE_ADAPTER, SVG_SANITIZER } from './domain/media-ports.js';
import { ImageSizeInspector } from './infrastructure/image-size.inspector.js';
import { LocalDiskStorage } from './infrastructure/local-disk.storage.js';
import { PrismaMediaRepository } from './infrastructure/prisma-media.repository.js';
import { SanitizeHtmlSvgSanitizer } from './infrastructure/sanitize-html-svg.sanitizer.js';
import { AdminMediaController } from './interface/admin-media.controller.js';
import { MediaFilesController } from './interface/media-files.controller.js';

/**
 * Módulo media (HU-CRU-50). Ver README.md. Exporta `MediaUsageRegistry` (dónde se usa cada
 * archivo) y `MediaLookupService` (validar y mostrar los archivos que eligen otros módulos).
 */
@Module({
  imports: [AuditModule],
  controllers: [AdminMediaController, MediaFilesController],
  providers: [
    UploadMediaUseCase,
    ListMediaUseCase,
    UpdateMediaAltTextUseCase,
    DeleteMediaUseCase,
    GetMediaContentUseCase,
    MediaUsageRegistry,
    MediaLookupService,
    { provide: MEDIA_REPOSITORY, useClass: PrismaMediaRepository },
    { provide: STORAGE_ADAPTER, useClass: LocalDiskStorage },
    { provide: IMAGE_INSPECTOR, useClass: ImageSizeInspector },
    { provide: SVG_SANITIZER, useClass: SanitizeHtmlSvgSanitizer },
  ],
  exports: [MediaUsageRegistry, MediaLookupService],
})
export class MediaModule {}
