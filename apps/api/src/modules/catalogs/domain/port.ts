import type { CatalogListFilter, CatalogPage } from '../../../shared/catalog/catalog-list.js';

/** Puerto (HU-CRU-04). `mediaIds` en el orden del carrusel. */
export interface PortRecord {
  id: string;
  name: string;
  countryCode: string;
  shortDescription: string | null;
  mapUrl: string | null;
  mediaIds: string[];
  isActive: boolean;
  updatedAt: Date;
}

export interface PortData {
  name: string;
  countryCode: string;
  shortDescription: string | null;
  mapUrl: string | null;
  mediaIds: string[];
}

export interface PortRepository {
  list(filter: CatalogListFilter): Promise<CatalogPage<PortRecord>>;
  /** Activos cuyo nombre contiene `search` (la base compara sin mayúsculas ni tildes). */
  suggest(search: string | undefined, take: number): Promise<PortRecord[]>;
  findById(id: string): Promise<PortRecord | null>;
  findByNameAndCountry(name: string, countryCode: string): Promise<PortRecord | null>;
  create(data: PortData): Promise<PortRecord>;
  /** Reemplaza las imágenes en la misma transacción. */
  update(id: string, data: PortData): Promise<PortRecord>;
  setActive(id: string, isActive: boolean): Promise<PortRecord>;
  delete(id: string): Promise<void>;
}

export const PORT_REPOSITORY = Symbol('PORT_REPOSITORY');
