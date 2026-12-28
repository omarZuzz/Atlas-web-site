import { ConflictException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { AuditService } from '../../audit/application/audit.service.js';
import { MEDIA_REPOSITORY, type MediaRepository } from '../domain/media-file.js';
import { STORAGE_ADAPTER, type StorageAdapter } from '../domain/media-ports.js';
import { MEDIA_MESSAGES } from './media-messages.js';
import { MediaUsageRegistry } from './media-usage.registry.js';

export interface DeleteMediaCommand {
  id: string;
  userId: string;
  ip: string | null;
  userAgent: string | null;
}

/**
 * HU-CRU-50 · criterio 5: no se elimina un archivo en uso; responde 409 con la lista de lugares.
 * Algunas llaves foráneas a `media_files` son ON DELETE SET NULL y la base no lo impediría:
 * la regla vive aquí, con los proveedores de uso que registra cada módulo.
 */
@Injectable()
export class DeleteMediaUseCase {
  private readonly logger = new Logger(DeleteMediaUseCase.name);

  constructor(
    @Inject(MEDIA_REPOSITORY) private readonly repository: MediaRepository,
    @Inject(STORAGE_ADAPTER) private readonly storage: StorageAdapter,
    private readonly usages: MediaUsageRegistry,
    private readonly audit: AuditService,
  ) {}

  async execute(command: DeleteMediaCommand): Promise<void> {
    const media = await this.repository.findById(command.id);
    if (!media) throw new NotFoundException(MEDIA_MESSAGES.notFound);

    const usages = await this.usages.findUsages(media.id);
    if (usages.length > 0) {
      throw new ConflictException(MEDIA_MESSAGES.inUse(usages.map((usage) => usage.label)));
    }

    await this.repository.delete(media.id);
    // El registro ya no existe: si el archivo no se puede borrar del disco queda huérfano, pero
    // nunca se sirve (la ruta pública exige que esté registrado).
    await this.storage.delete(media.storageKey).catch((error: unknown) => {
      this.logger.warn(
        `No se pudo borrar ${media.storageKey} del almacenamiento: ${(error as Error).message}`,
      );
    });
    await this.audit.record({
      userId: command.userId,
      action: 'media.delete',
      entity: 'media',
      entityId: media.id,
      before: {
        originalName: media.originalName,
        mimeType: media.mimeType,
        sizeBytes: media.sizeBytes,
        url: media.url,
      },
      ip: command.ip,
      userAgent: command.userAgent,
    });
  }
}
