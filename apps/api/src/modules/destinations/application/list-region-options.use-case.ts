import { Inject, Injectable } from '@nestjs/common';
import { REGION_REPOSITORY, type RegionRecord, type RegionRepository } from '../domain/region.js';

/** HU-CRU-09: solo regiones activas para el selector de paquetes nuevos. */
@Injectable()
export class ListRegionOptionsUseCase {
  constructor(@Inject(REGION_REPOSITORY) private readonly regions: RegionRepository) {}

  execute(): Promise<RegionRecord[]> {
    return this.regions.listActive();
  }
}
