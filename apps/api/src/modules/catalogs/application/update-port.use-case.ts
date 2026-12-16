import { Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import { PORT_REPOSITORY, type PortData, type PortRepository } from '../domain/port.js';
import {
  attachPortImagesOne,
  findPortOrFail,
  portSnapshot,
  preparePort,
  rethrowPortDuplicate,
  type PortView,
} from './port-support.js';

/** HU-CRU-04: edita el puerto y reemplaza su carrusel; los itinerarios ven los datos nuevos. */
@Injectable()
export class UpdatePortUseCase {
  constructor(
    @Inject(PORT_REPOSITORY) private readonly ports: PortRepository,
    private readonly media: MediaLookupService,
    private readonly audit: AuditService,
  ) {}

  async execute(id: string, input: PortData, actor: ActorContext): Promise<PortView> {
    const before = await findPortOrFail(this.ports, id);
    const data = await preparePort(this.ports, this.media, input, { excludeId: id });
    const port = await this.ports.update(id, data).catch(rethrowPortDuplicate(data));
    await this.audit.record({
      userId: actor.actorId,
      action: 'port.update',
      entity: 'ports',
      entityId: id,
      before: portSnapshot(before),
      after: portSnapshot(port),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return attachPortImagesOne(this.media, port);
  }
}
