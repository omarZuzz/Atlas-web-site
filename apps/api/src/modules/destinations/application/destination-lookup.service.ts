import { Inject, Injectable } from '@nestjs/common';
import { normalizeForSearch } from '@atlas/shared';
import { REGION_REPOSITORY, type RegionRecord, type RegionRepository } from '../domain/region.js';
import { SPECIAL_EVENT_REPOSITORY, type SpecialEventRepository } from '../domain/special-event.js';

export interface DestinationRef {
  id: string;
  name: string;
  /** Región: activa. Evento: activo y no vencido (HU-CRU-09 · criterio 2). */
  selectable: boolean;
}

/** Región tal como la muestra el sitio público. */
export interface PublicRegionRef {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
}

const toPublicRegion = (region: RegionRecord): PublicRegionRef => ({
  id: region.id,
  name: region.name,
  slug: region.slug,
  sortOrder: region.sortOrder,
});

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

  /** Sitio público (D-77): región para el filtro por slug, aunque esté inactiva. */
  async regionBySlug(slug: string): Promise<PublicRegionRef | null> {
    const region = await this.regions.findBySlug(slug);
    return region ? toPublicRegion(region) : null;
  }

  /** Sitio público (D-77): nombre, slug y orden de cada región pedida. */
  async publicRegions(ids: readonly string[]): Promise<Map<string, PublicRegionRef>> {
    const rows = await Promise.all([...new Set(ids)].map((id) => this.regions.findById(id)));
    return new Map(rows.flatMap((row) => (row ? [[row.id, toPublicRegion(row)] as const] : [])));
  }

  /** HU-CRU-54: región activa con ese nombre (sin mayúsculas ni tildes). */
  async activeRegionByName(name: string): Promise<DestinationRef | null> {
    const key = normalizeForSearch(name);
    const region = (await this.regions.listActive()).find(
      (row) => normalizeForSearch(row.name) === key,
    );
    return region ? { id: region.id, name: region.name, selectable: true } : null;
  }

  /** HU-CRU-54: evento activo y sin vencer con ese nombre. */
  async selectableEventByName(
    name: string,
    now: Date = new Date(),
  ): Promise<DestinationRef | null> {
    const key = normalizeForSearch(name);
    const event = (await this.events.listSelectable(now)).find(
      (row) => normalizeForSearch(row.name) === key,
    );
    return event ? { id: event.id, name: event.name, selectable: true } : null;
  }

  async specialEvent(id: string, now: Date = new Date()): Promise<DestinationRef | null> {
    const event = await this.events.findById(id);
    if (!event) return null;
    const expired = event.endsAt !== null && event.endsAt.getTime() <= now.getTime();
    return { id: event.id, name: event.name, selectable: event.isActive && !expired };
  }
}
