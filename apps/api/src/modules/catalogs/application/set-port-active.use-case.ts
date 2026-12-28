import { Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import { PORT_REPOSITORY, type PortRepository } from '../domain/port.js';
import { attachPortImagesOne, findPortOrFail, type PortView } from './port-support.js';

/** HU-CRU-04 · criterio 3: inactivo sale del buscador; los itinerarios que lo usan no cambian. */
@Injectable()
export class SetPortActiveUseCase {
  constructor(
    @Inject(PORT_REPOSITORY) private readonly ports: PortRepository,
    private readonly media: MediaLookupService,
    private readonly audit: AuditService,
  ) {}

  async execute(id: string, isActive: boolean, actor: ActorContext): Promise<PortView> {
    const before = await findPortOrFail(this.ports, id);
    if (before.isActive === isActive) return attachPortImagesOne(this.media, before);
    const port = await this.ports.setActive(id, isActive);
    await this.audit.record({
      userId: actor.actorId,
      action: isActive ? 'port.activate' : 'port.deactivate',
      entity: 'ports',
      entityId: id,
      before: { isActive: before.isActive },
      after: { isActive },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return attachPortImagesOne(this.media, port);
  }
}
