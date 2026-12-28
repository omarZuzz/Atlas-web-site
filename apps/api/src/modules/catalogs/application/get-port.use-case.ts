import { Inject, Injectable } from '@nestjs/common';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import { PORT_REPOSITORY, type PortRepository } from '../domain/port.js';
import { attachPortImagesOne, findPortOrFail, type PortView } from './port-support.js';

@Injectable()
export class GetPortUseCase {
  constructor(
    @Inject(PORT_REPOSITORY) private readonly ports: PortRepository,
    private readonly media: MediaLookupService,
  ) {}

  async execute(id: string): Promise<PortView> {
    return attachPortImagesOne(this.media, await findPortOrFail(this.ports, id));
  }
}
