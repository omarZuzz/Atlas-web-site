import { Inject, Injectable } from '@nestjs/common';
import type { MediaFile as MediaView } from '@atlas/shared';
import { MEDIA_REPOSITORY, type MediaRepository } from '../domain/media-file.js';
import { toMediaView } from './media-view.js';

/**
 * Servicio público de `media`: los módulos que guardan ids de archivos (logos, galerías) los
 * validan contra su perfil y los muestran con sus datos, sin consultar `media_files`.
 */
@Injectable()
export class MediaLookupService {
  constructor(@Inject(MEDIA_REPOSITORY) private readonly repository: MediaRepository) {}

  /** Archivos encontrados por id; los que no existen no aparecen en el mapa. */
  async findViews(ids: readonly string[]): Promise<Map<string, MediaView>> {
    const unique = [...new Set(ids)];
    const files = await this.repository.findManyByIds(unique);
    return new Map(files.map((file) => [file.id, toMediaView(file)]));
  }
}
