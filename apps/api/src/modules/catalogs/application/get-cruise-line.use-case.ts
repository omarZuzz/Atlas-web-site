import { Inject, Injectable } from '@nestjs/common';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import { CRUISE_LINE_REPOSITORY, type CruiseLineRepository } from '../domain/cruise-line.js';
import { findCruiseLineOrFail } from './cruise-line-support.js';
import { attachLogo, type CruiseLineView } from './cruise-line-view.js';

@Injectable()
export class GetCruiseLineUseCase {
  constructor(
    @Inject(CRUISE_LINE_REPOSITORY) private readonly lines: CruiseLineRepository,
    private readonly media: MediaLookupService,
  ) {}

  async execute(id: string): Promise<CruiseLineView> {
    return attachLogo(this.media, await findCruiseLineOrFail(this.lines, id));
  }
}
