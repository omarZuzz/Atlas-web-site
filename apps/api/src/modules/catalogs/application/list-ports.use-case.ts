import { Inject, Injectable } from '@nestjs/common';
import type { CatalogListFilter, CatalogPage } from '../../../shared/catalog/catalog-list.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import { PORT_REPOSITORY, type PortRepository } from '../domain/port.js';
import { attachPortImages, type PortView } from './port-support.js';

/** HU-CRU-04: listado de puertos con búsqueda y filtro de estado. */
@Injectable()
export class ListPortsUseCase {
  constructor(
    @Inject(PORT_REPOSITORY) private readonly ports: PortRepository,
    private readonly media: MediaLookupService,
  ) {}

  async execute(filter: CatalogListFilter): Promise<CatalogPage<PortView>> {
    const page = await this.ports.list(filter);
    return { ...page, items: await attachPortImages(this.media, page.items) };
  }
}
