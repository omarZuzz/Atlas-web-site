import {
  CRUISE_TYPES,
  PUBLIC_MONTH_PATTERN,
  PUBLIC_PACKAGE_SORTS,
  type CruiseType,
  type PublicPackageListQuery,
  type PublicPackageSort,
} from '@atlas/shared';

/** Cruceros por página del buscador (múltiplo de 2, 3 y 4 para que la grilla quede pareja). */
export const SEARCH_PAGE_SIZE = 12;

/**
 * Filtros del buscador tal como viajan en la URL:
 * `?region=&month=&cruiseLine=&cruiseType=&sort=&page=`.
 */
export interface SearchFilters {
  region: string | null;
  month: string | null;
  cruiseLine: string | null;
  /** D-86: marítimo o fluvial. */
  cruiseType: CruiseType | null;
  sort: PublicPackageSort;
  page: number;
}

export type RawSearchParams = Record<string, string | string[] | undefined>;

const DEFAULT_SORT: PublicPackageSort = 'next-departure';

/** El primer valor del parámetro, sin espacios; `null` si viene vacío. */
const first = (value: string | string[] | undefined): string | null => {
  const text = (Array.isArray(value) ? value[0] : value)?.trim();
  return text ? text : null;
};

const isSort = (value: string | null): value is PublicPackageSort =>
  (PUBLIC_PACKAGE_SORTS as readonly string[]).includes(value ?? '');

const isCruiseType = (value: string | null): value is CruiseType =>
  (CRUISE_TYPES as readonly string[]).includes(value ?? '');

/**
 * Lee los filtros de la URL. Un valor que la API rechazaría (mes mal escrito, orden desconocido,
 * página no numérica) se ignora: el buscador muestra resultados en vez de un error.
 */
export const parseSearchParams = (params: RawSearchParams): SearchFilters => {
  const month = first(params.month);
  const cruiseType = first(params.cruiseType);
  const sort = first(params.sort);
  const page = Number(first(params.page));
  return {
    region: first(params.region),
    month: month && PUBLIC_MONTH_PATTERN.test(month) ? month : null,
    cruiseLine: first(params.cruiseLine),
    cruiseType: isCruiseType(cruiseType) ? cruiseType : null,
    sort: isSort(sort) ? sort : DEFAULT_SORT,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
};

/** Consulta para `GET /packages`. */
export const toListQuery = (filters: SearchFilters): PublicPackageListQuery => ({
  page: filters.page,
  pageSize: SEARCH_PAGE_SIZE,
  sort: filters.sort,
  ...(filters.region && { region: filters.region }),
  ...(filters.month && { month: filters.month }),
  ...(filters.cruiseLine && { cruiseLineId: filters.cruiseLine }),
  ...(filters.cruiseType && { cruiseType: filters.cruiseType }),
});

/** URL del buscador con esos filtros; omite los valores por defecto para que quede corta. */
export const searchPageHref = (filters: SearchFilters, page = 1): string => {
  const params = new URLSearchParams();
  if (filters.region) params.set('region', filters.region);
  if (filters.month) params.set('month', filters.month);
  if (filters.cruiseLine) params.set('cruiseLine', filters.cruiseLine);
  if (filters.cruiseType) params.set('cruiseType', filters.cruiseType);
  if (filters.sort !== DEFAULT_SORT) params.set('sort', filters.sort);
  if (page > 1) params.set('page', String(page));
  const query = params.toString();
  return query ? `/buscar?${query}` : '/buscar';
};

export const hasFilters = (filters: SearchFilters): boolean =>
  Boolean(filters.region ?? filters.month ?? filters.cruiseLine ?? filters.cruiseType);

/** Los mismos filtros sin destino, mes, naviera ni tipo ("Limpiar filtros"); conserva el orden. */
export const clearFilters = (filters: SearchFilters): SearchFilters => ({
  ...filters,
  region: null,
  month: null,
  cruiseLine: null,
  cruiseType: null,
  page: 1,
});

/**
 * Páginas a mostrar en la paginación: la primera, la última y las vecinas de la actual; `null`
 * marca un salto ("…").
 */
export const pageItems = (current: number, total: number): (number | null)[] => {
  const pages = [...new Set([1, current - 1, current, current + 1, total])]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);
  return pages.flatMap((page, index) =>
    index > 0 && page - (pages[index - 1] ?? page) > 1 ? [null, page] : [page],
  );
};
