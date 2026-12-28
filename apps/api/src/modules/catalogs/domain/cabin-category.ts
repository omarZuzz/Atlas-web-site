/** Categoría de cabina de un barco (HU-CRU-03). Tamaños en m² como texto decimal (`Decimal(6,2)`). */
export interface CabinCategoryRecord {
  id: string;
  shipId: string;
  name: string;
  description: string | null;
  sizeMinM2: string | null;
  sizeMaxM2: string | null;
  mediaId: string | null;
  sortOrder: number;
  isActive: boolean;
  updatedAt: Date;
}

export interface CabinCategoryData {
  name: string;
  description: string | null;
  sizeMinM2: string | null;
  sizeMaxM2: string | null;
  mediaId: string | null;
}

export interface CabinCategoryRepository {
  /** En el orden del barco (`sort_order`). */
  listByShip(shipId: string): Promise<CabinCategoryRecord[]>;
  findById(id: string): Promise<CabinCategoryRecord | null>;
  /** Nombre único dentro del barco; la base compara sin mayúsculas ni tildes. */
  nameTaken(shipId: string, name: string, excludeId?: string): Promise<boolean>;
  nextSortOrder(shipId: string): Promise<number>;
  create(shipId: string, data: CabinCategoryData, sortOrder: number): Promise<CabinCategoryRecord>;
  update(id: string, data: CabinCategoryData): Promise<CabinCategoryRecord>;
  setActive(id: string, isActive: boolean): Promise<CabinCategoryRecord>;
  delete(id: string): Promise<void>;
  /** `ids` trae todas las categorías del barco en el orden nuevo. */
  reorder(shipId: string, ids: readonly string[]): Promise<void>;
}

export const CABIN_CATEGORY_REPOSITORY = Symbol('CABIN_CATEGORY_REPOSITORY');
