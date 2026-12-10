import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { REGION_REPOSITORY, type RegionRecord, type RegionRepository } from '../domain/region.js';
import { REGION_MESSAGES } from './destination-messages.js';

@Injectable()
export class GetRegionUseCase {
  constructor(@Inject(REGION_REPOSITORY) private readonly regions: RegionRepository) {}

  async execute(id: string): Promise<RegionRecord> {
    const region = await this.regions.findById(id);
    if (!region) throw new NotFoundException(REGION_MESSAGES.notFound);
    return region;
  }
}
