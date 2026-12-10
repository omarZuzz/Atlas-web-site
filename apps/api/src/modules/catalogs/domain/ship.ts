import type { CatalogListFilter, CatalogPage } from '../../../shared/catalog/catalog-list.js';

export interface ShipImageRecord {
  mediaId: string;
  isCover: boolean;
}

/** Barco (HU-CRU-02). Eslora y manga como texto decimal (`Decimal(8,2)`). */
export interface ShipRecord {
  id: string;
  cruiseLineId: string;
  cruiseLineName: string;
  cruiseLineActive: boolean;
  name: string;
  description: string;
  videoUrl: string | null;
  yearBuilt: number;
  yearRenovated: number | null;
  tonnage: number;
  maxPassengers: number;
  totalCabins: number | null;
  crew: number | null;
  lengthFt: string | null;
  beamFt: string | null;
  flag: string | null;
  /** Calculada por MySQL (`ROUND(tonnage / max_passengers)`): solo lectura. */
  spaceRatio: number | null;
  isActive: boolean;
  /** En el orden de la galería. */
  images: ShipImageRecord[];
  activeCabinCategoryCount: number;
  updatedAt: Date;
}

export interface ShipData {
  cruiseLineId: string;
  name: string;
  description: string;
  videoUrl: string | null;
  yearBuilt: number;
  yearRenovated: number | null;
  tonnage: number;
  maxPassengers: number;
  totalCabins: number | null;
  crew: number | null;
  lengthFt: string | null;
  beamFt: string | null;
  flag: string | null;
  images: ShipImageRecord[];
}

export interface ShipListFilter extends CatalogListFilter {
  cruiseLineId?: string;
}

export interface ShipRepository {
  list(filter: ShipListFilter): Promise<CatalogPage<ShipRecord>>;
  /** D-36: activos, de naviera activa y con al menos una categoría activa. */
  listSelectable(cruiseLineId?: string): Promise<ShipRecord[]>;
  findById(id: string): Promise<ShipRecord | null>;
  /** Nombre único dentro de la naviera; la base compara sin mayúsculas ni tildes. */
  nameTaken(cruiseLineId: string, name: string, excludeId?: string): Promise<boolean>;
  create(data: ShipData): Promise<ShipRecord>;
  /** Reemplaza la galería en la misma transacción. */
  update(id: string, data: ShipData): Promise<ShipRecord>;
  setActive(id: string, isActive: boolean): Promise<ShipRecord>;
  delete(id: string): Promise<void>;
}

export const SHIP_REPOSITORY = Symbol('SHIP_REPOSITORY');

/** Deja la descripción como texto plano en párrafos (D-38). */
export interface PlainTextSanitizer {
  sanitize(text: string): string;
}

export const PLAIN_TEXT_SANITIZER = Symbol('PLAIN_TEXT_SANITIZER');
