import { Inject, Injectable } from '@nestjs/common';
import {
  buildPaginationMeta,
  MEDIA_PROFILES,
  type MediaProfile,
  type PaginatedResponse,
} from '@atlas/shared';
import { MEDIA_REPOSITORY, type MediaFile, type MediaRepository } from '../domain/media-file.js';

export interface ListMediaQuery {
  search?: string;
  /** Filtra por los tipos que admite el perfil. */
  profile?: MediaProfile;
  page: number;
  pageSize: number;
}

/** HU-CRU-50 · criterio 6: biblioteca de archivos con búsqueda, del más reciente al más antiguo. */
@Injectable()
export class ListMediaUseCase {
  constructor(@Inject(MEDIA_REPOSITORY) private readonly repository: MediaRepository) {}

  async execute(query: ListMediaQuery): Promise<PaginatedResponse<MediaFile>> {
    const search = query.search?.trim() || undefined;
    const { items, totalItems } = await this.repository.list({
      search,
      mimeTypes: query.profile ? MEDIA_PROFILES[query.profile].types : undefined,
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    });
    return { data: items, meta: buildPaginationMeta(query.page, query.pageSize, totalItems) };
  }
}
