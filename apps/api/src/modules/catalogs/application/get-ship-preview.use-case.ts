import { Injectable, NotFoundException } from '@nestjs/common';
import type { ShipPreview } from '@atlas/shared';
import { SHIP_MESSAGES } from './catalog-messages.js';
import { CatalogLookupService } from './catalog-lookup.service.js';

/** HU-CRU-10 · criterio 1: naviera, logo, portada y ficha técnica del barco elegido. */
@Injectable()
export class GetShipPreviewUseCase {
  constructor(private readonly lookup: CatalogLookupService) {}

  async execute(id: string): Promise<ShipPreview> {
    const preview = await this.lookup.shipPreview(id);
    if (!preview) throw new NotFoundException(SHIP_MESSAGES.notFound);
    return preview;
  }
}
