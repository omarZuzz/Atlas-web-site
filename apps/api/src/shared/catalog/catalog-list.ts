import type { CatalogStatusFilter } from '@atlas/shared';

/** Filtro común de los listados de catálogos, ya traducido para el repositorio. */
export interface CatalogListFilter {
  search?: string;
  /** `undefined` = todos. */
  isActive?: boolean;
  skip: number;
  take: number;
}

export interface CatalogPage<T> {
  items: T[];
  totalItems: number;
}

export const toActiveFilter = (status: CatalogStatusFilter): boolean | undefined =>
  status === 'all' ? undefined : status === 'active';

/** Quien arma un paquete necesita los selectores aunque no administre catálogos. */
export const CATALOG_PICKER_PERMISSIONS = [
  'catalogs.manage',
  'packages.create',
  'packages.edit',
] as const;
