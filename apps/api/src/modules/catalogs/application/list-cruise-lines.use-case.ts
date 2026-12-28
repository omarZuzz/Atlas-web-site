import { Inject, Injectable } from '@nestjs/common';
import type { CatalogListFilter, CatalogPage } from '../../../shared/catalog/catalog-list.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import { CRUISE_LINE_REPOSITORY, type CruiseLineRepository } from '../domain/cruise-line.js';
import { attachLogos, type CruiseLineView } from './cruise-line-view.js';

/** HU-CRU-01: listado de navieras con búsqueda y filtro de estado. */
@Injectable()
export class ListCruiseLinesUseCase {
  constructor(
    @Inject(CRUISE_LINE_REPOSITORY) private readonly lines: CruiseLineRepository,
    private readonly media: MediaLookupService,
  ) {}

  async execute(filter: CatalogListFilter): Promise<CatalogPage<CruiseLineView>> {
    const page = await this.lines.list(filter);
    return { ...page, items: await attachLogos(this.media, page.items) };
  }
}
