import type { CatalogListFilter, CatalogPage } from '../../../shared/catalog/catalog-list.js';

/** Evento especial (HU-CRU-09), p. ej. Cyber Day. */
export interface SpecialEventRecord {
  id: string;
  name: string;
  slug: string;
  startsAt: Date | null;
  endsAt: Date | null;
  isActive: boolean;
  updatedAt: Date;
}

export interface SpecialEventData {
  name: string;
  slug: string;
  startsAt: Date | null;
  endsAt: Date | null;
}

export interface SpecialEventRepository {
  list(filter: CatalogListFilter): Promise<CatalogPage<SpecialEventRecord>>;
  /** Activos y sin vencer a `now` (selector del paquete, criterio 2). */
  listSelectable(now: Date): Promise<SpecialEventRecord[]>;
  findById(id: string): Promise<SpecialEventRecord | null>;
  /** El slug es único; el nombre no (puede repetirse en otro año). */
  slugTaken(slug: string, excludeId?: string): Promise<boolean>;
  create(data: SpecialEventData): Promise<SpecialEventRecord>;
  update(id: string, data: SpecialEventData): Promise<SpecialEventRecord>;
  setActive(id: string, isActive: boolean): Promise<SpecialEventRecord>;
  delete(id: string): Promise<void>;
}

export const SPECIAL_EVENT_REPOSITORY = Symbol('SPECIAL_EVENT_REPOSITORY');

/** HU-CRU-09 · criterio 2: un evento vencido no se ofrece en registros nuevos. */
export const isEventExpired = (event: Pick<SpecialEventRecord, 'endsAt'>, now: Date): boolean =>
  event.endsAt !== null && event.endsAt.getTime() <= now.getTime();
