import type { CatalogListFilter, CatalogPage } from '../../../shared/catalog/catalog-list.js';

/** Naviera (HU-CRU-01). Montos en USD como texto decimal (`Decimal(10,2)`). */
export interface CruiseLineRecord {
  id: string;
  name: string;
  logoMediaId: string;
  tipsPrepaidPerNightUsd: string | null;
  tipsOnboardPerNightUsd: string | null;
  tipsNotes: string | null;
  isActive: boolean;
  shipCount: number;
  updatedAt: Date;
}

export interface CruiseLineData {
  name: string;
  logoMediaId: string;
  tipsPrepaidPerNightUsd: string | null;
  tipsOnboardPerNightUsd: string | null;
  tipsNotes: string | null;
}

export interface CruiseLineRepository {
  list(filter: CatalogListFilter): Promise<CatalogPage<CruiseLineRecord>>;
  /** Activas, por nombre (selector de barcos, criterio 4). */
  listActive(): Promise<CruiseLineRecord[]>;
  findById(id: string): Promise<CruiseLineRecord | null>;
  /** La base compara sin mayúsculas ni tildes. */
  nameTaken(name: string, excludeId?: string): Promise<boolean>;
  create(data: CruiseLineData): Promise<CruiseLineRecord>;
  update(id: string, data: CruiseLineData): Promise<CruiseLineRecord>;
  setActive(id: string, isActive: boolean): Promise<CruiseLineRecord>;
  delete(id: string): Promise<void>;
}

export const CRUISE_LINE_REPOSITORY = Symbol('CRUISE_LINE_REPOSITORY');
