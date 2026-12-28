import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { MediaMimeType } from '@atlas/shared';
import { MEDIA_REPOSITORY, type MediaRepository } from '../domain/media-file.js';
import { STORAGE_ADAPTER, type StorageAdapter } from '../domain/media-ports.js';
import { MEDIA_MESSAGES } from './media-messages.js';

export interface MediaContent {
  data: Buffer;
  mimeType: MediaMimeType;
}

/** Sirve un archivo del almacenamiento local, solo si está registrado en `media_files`. */
@Injectable()
export class GetMediaContentUseCase {
  constructor(
    @Inject(MEDIA_REPOSITORY) private readonly repository: MediaRepository,
    @Inject(STORAGE_ADAPTER) private readonly storage: StorageAdapter,
  ) {}

  async execute(storageKey: string): Promise<MediaContent> {
    const media = await this.repository.findByStorageKey(storageKey);
    const data = media ? await this.storage.read(storageKey) : null;
    if (!media || !data) throw new NotFoundException(MEDIA_MESSAGES.notFound);
    return { data, mimeType: media.mimeType };
  }
}
