import type { InclusionKind, InclusionSuggestedType } from '@atlas/shared';
import type { CatalogListFilter, CatalogPage } from '../../../shared/catalog/catalog-list.js';

/** Ítem de la lista maestra "Incluye / No incluye" (HU-CRU-07). */
export interface InclusionItemRecord {
  id: string;
  label: string;
  icon: string | null;
  suggestedType: InclusionSuggestedType;
  isActive: boolean;
  updatedAt: Date;
}

export interface InclusionItemData {
  label: string;
  icon: string | null;
  suggestedType: InclusionSuggestedType;
}

export interface InclusionItemRepository {
  list(filter: CatalogListFilter): Promise<CatalogPage<InclusionItemRecord>>;
  /** Activos, por texto (selector del paquete y de la naviera). */
  listActive(): Promise<InclusionItemRecord[]>;
  findById(id: string): Promise<InclusionItemRecord | null>;
  findManyByIds(ids: readonly string[]): Promise<InclusionItemRecord[]>;
  /** La base compara sin mayúsculas ni tildes (criterio 2). */
  findByLabel(label: string): Promise<InclusionItemRecord | null>;
  create(data: InclusionItemData): Promise<InclusionItemRecord>;
  update(id: string, data: InclusionItemData): Promise<InclusionItemRecord>;
  setActive(id: string, isActive: boolean): Promise<InclusionItemRecord>;
  delete(id: string): Promise<void>;
}

export const INCLUSION_ITEM_REPOSITORY = Symbol('INCLUSION_ITEM_REPOSITORY');

/** Ítem habitual de una naviera (`cruise_line_inclusion_defaults`, D-35). */
export interface CruiseLineInclusionData {
  inclusionItemId: string;
  kind: InclusionKind;
  detail: string | null;
}

export interface CruiseLineInclusionRepository {
  /** En su orden (`sort_order`). */
  listByCruiseLine(cruiseLineId: string): Promise<CruiseLineInclusionData[]>;
  /** Reemplaza la lista completa en una transacción. */
  replace(cruiseLineId: string, items: readonly CruiseLineInclusionData[]): Promise<void>;
}

export const CRUISE_LINE_INCLUSION_REPOSITORY = Symbol('CRUISE_LINE_INCLUSION_REPOSITORY');
