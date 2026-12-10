import { Inject, Injectable } from '@nestjs/common';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import { SHIP_REPOSITORY, type ShipRepository } from '../domain/ship.js';
import { findShipOrFail } from './ship-support.js';
import { attachGallery, type ShipView } from './ship-view.js';

@Injectable()
export class GetShipUseCase {
  constructor(
    @Inject(SHIP_REPOSITORY) private readonly ships: ShipRepository,
    private readonly media: MediaLookupService,
  ) {}

  async execute(id: string): Promise<ShipView> {
    return attachGallery(this.media, await findShipOrFail(this.ships, id));
  }
}
