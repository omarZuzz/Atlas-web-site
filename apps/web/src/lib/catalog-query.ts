import { PAGINATION_DEFAULT_PAGE_SIZE, type CatalogStatusFilter } from '@atlas/shared';

/** Parámetros de la URL de un listado del panel, en español (`?q=&estado=&pagina=`). */
export type CatalogSearchParams = Partial<Record<'q' | 'estado' | 'pagina', string | string[]>>;

export const STATUS_PARAMS = {
  todos: 'all',
  activos: 'active',
  inactivos: 'inactive',
} as const satisfies Record<string, CatalogStatusFilter>;
export type StatusParam = keyof typeof STATUS_PARAMS;

export interface CatalogQuery {
  page: number;
  search: string;
  status: StatusParam;
}

const first = (value: string | string[] | undefined): string =>
  (Array.isArray(value) ? value[0] : value) ?? '';

export const parseCatalogQuery = (params: CatalogSearchParams): CatalogQuery => {
  const page = Number(first(params.pagina));
  const status = first(params.estado);
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    search: first(params.q).trim().slice(0, 100),
    status: status in STATUS_PARAMS ? (status as StatusParam) : 'todos',
  };
};

/** Query string para la API (`?page=1&pageSize=20&search=…&status=…`). */
export const toApiQuery = (
  query: CatalogQuery,
  pageSize: number = PAGINATION_DEFAULT_PAGE_SIZE,
): string => {
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(pageSize),
    status: STATUS_PARAMS[query.status],
  });
  if (query.search) params.set('search', query.search);
  return `?${params.toString()}`;
};

/** Enlace del panel que conserva búsqueda y filtro (sin los valores por defecto). */
export const catalogHref = (basePath: string, query: CatalogQuery): string => {
  const params = new URLSearchParams();
  if (query.search) params.set('q', query.search);
  if (query.status !== 'todos') params.set('estado', query.status);
  if (query.page > 1) params.set('pagina', String(query.page));
  const text = params.toString();
  return text ? `${basePath}?${text}` : basePath;
};
