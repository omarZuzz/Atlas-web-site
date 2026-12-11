import type { CatalogListFilter, CatalogPage } from '../../../shared/catalog/catalog-list.js';

/** Región de destino (HU-CRU-09): Caribe, Mediterráneo, Sudamérica… */
export interface RegionRecord {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
  updatedAt: Date;
}

export interface RegionData {
  name: string;
  slug: string;
}

export interface RegionRepository {
  list(filter: CatalogListFilter): Promise<CatalogPage<RegionRecord>>;
  /** Activas, en su orden (selector del paquete). */
  listActive(): Promise<RegionRecord[]>;
  /** Ids de todas las regiones (para validar un cambio de orden). */
  listIds(): Promise<string[]>;
  findById(id: string): Promise<RegionRecord | null>;
  /** Sitio público: el filtro por región usa el slug (D-77). */
  findBySlug(slug: string): Promise<RegionRecord | null>;
  /** Qué campo choca con otra región (la base compara sin mayúsculas ni tildes). */
  findConflict(data: RegionData, excludeId?: string): Promise<'name' | 'slug' | null>;
  nextSortOrder(): Promise<number>;
  create(data: RegionData & { sortOrder: number }): Promise<RegionRecord>;
  update(id: string, data: RegionData): Promise<RegionRecord>;
  setActive(id: string, isActive: boolean): Promise<RegionRecord>;
  delete(id: string): Promise<void>;
  /** Guarda `sort_order` = posición en la lista, en una transacción. */
  reorder(ids: readonly string[]): Promise<void>;
}

export const REGION_REPOSITORY = Symbol('REGION_REPOSITORY');
