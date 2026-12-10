import { Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import { PORT_REPOSITORY, type PortData, type PortRepository } from '../domain/port.js';
import {
  attachPortImagesOne,
  portSnapshot,
  preparePort,
  rethrowPortDuplicate,
  type PortView,
} from './port-support.js';

/** HU-CRU-04 · criterio 2: crea el puerto (también desde el itinerario) y queda activo. */
@Injectable()
export class CreatePortUseCase {
  constructor(
    @Inject(PORT_REPOSITORY) private readonly ports: PortRepository,
    private readonly media: MediaLookupService,
    private readonly audit: AuditService,
  ) {}

  async execute(input: PortData, actor: ActorContext): Promise<PortView> {
    const data = await preparePort(this.ports, this.media, input);
    const port = await this.ports.create(data).catch(rethrowPortDuplicate(data));
    await this.audit.record({
      userId: actor.actorId,
      action: 'port.create',
      entity: 'ports',
      entityId: port.id,
      after: portSnapshot(port),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return attachPortImagesOne(this.media, port);
  }
}
