import { Inject, Injectable } from '@nestjs/common';
import { REGION_REPOSITORY, type RegionRepository } from '../domain/region.js';
import { SPECIAL_EVENT_REPOSITORY, type SpecialEventRepository } from '../domain/special-event.js';

export interface DestinationRef {
  id: string;
  name: string;
  /** Región: activa. Evento: activo y no vencido (HU-CRU-09 · criterio 2). */
  selectable: boolean;
}

/** Servicio público de `destinations` para `packages` (sin consultar sus tablas). */
@Injectable()
export class DestinationLookupService {
  constructor(
    @Inject(REGION_REPOSITORY) private readonly regions: RegionRepository,
    @Inject(SPECIAL_EVENT_REPOSITORY) private readonly events: SpecialEventRepository,
  ) {}

  async region(id: string): Promise<DestinationRef | null> {
    const region = await this.regions.findById(id);
    return region ? { id: region.id, name: region.name, selectable: region.isActive } : null;
  }

  async specialEvent(id: string, now: Date = new Date()): Promise<DestinationRef | null> {
    const event = await this.events.findById(id);
    if (!event) return null;
    const expired = event.endsAt !== null && event.endsAt.getTime() <= now.getTime();
    return { id: event.id, name: event.name, selectable: event.isActive && !expired };
  }
}
