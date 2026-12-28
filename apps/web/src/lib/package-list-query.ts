import {
  BUSINESS_DATE_PATTERN,
  PACKAGE_LIST_PAGE_SIZE,
  type PackageListTab,
  type PackageValidityFilter,
} from '@atlas/shared';

/** HU-CRU-24 · criterio 5: los filtros viajan en la URL del panel, en español. */
const PARAMS = {
  tab: 'pestana',
  search: 'q',
  cruiseLineId: 'naviera',
  shipId: 'barco',
  regionId: 'region',
  specialEventId: 'evento',
  validity: 'vigencia',
  createdFrom: 'desde',
  createdTo: 'hasta',
  page: 'pagina',
} as const;

export type PackageListSearchParams = Partial<
  Record<(typeof PARAMS)[keyof typeof PARAMS], string | string[]>
>;

export const TAB_PARAMS = {
  todos: 'ALL',
  publicados: 'PUBLISHED',
  inactivos: 'INACTIVE',
  papelera: 'TRASHED',
} as const satisfies Record<string, PackageListTab>;

export const VALIDITY_PARAMS = {
  vigentes: 'CURRENT',
  'vencen-pronto': 'EXPIRING',
  vencidos: 'EXPIRED',
} as const satisfies Record<string, PackageValidityFilter>;

export type TabParam = keyof typeof TAB_PARAMS;
export const TAB_ORDER = Object.keys(TAB_PARAMS) as TabParam[];
export type ValidityParam = keyof typeof VALIDITY_PARAMS;

export interface PackageListQueryState {
  tab: TabParam;
  search: string;
  cruiseLineId: string;
  shipId: string;
  regionId: string;
  specialEventId: string;
  validity: ValidityParam | '';
  createdFrom: string;
  createdTo: string;
  page: number;
}

const first = (value: string | string[] | undefined): string =>
  ((Array.isArray(value) ? value[0] : value) ?? '').trim();
const id = (value: string) => (/^[\w-]{1,191}$/.test(value) ? value : '');
const date = (value: string) => (BUSINESS_DATE_PATTERN.test(value) ? value : '');

/** Lee la URL y descarta lo que no es válido (la API vuelve a validar). */
export const parsePackageListQuery = (params: PackageListSearchParams): PackageListQueryState => {
  const tab = first(params.pestana);
  const validity = first(params.vigencia);
  const page = Number(first(params.pagina));
  const cruiseLineId = id(first(params.naviera));
  return {
    tab: tab in TAB_PARAMS ? (tab as TabParam) : 'todos',
    search: first(params.q).slice(0, 100),
    cruiseLineId,
    // El barco solo cuenta con su naviera (el selector depende de ella).
    shipId: cruiseLineId ? id(first(params.barco)) : '',
    regionId: id(first(params.region)),
    specialEventId: id(first(params.evento)),
    validity: validity in VALIDITY_PARAMS ? (validity as ValidityParam) : '',
    createdFrom: date(first(params.desde)),
    createdTo: date(first(params.hasta)),
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
};

/** `?page=…&pageSize=20&tab=…` para `GET /admin/packages`. */
export const toPackageListApiQuery = (query: PackageListQueryState): string => {
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(PACKAGE_LIST_PAGE_SIZE),
    tab: TAB_PARAMS[query.tab],
  });
  if (query.search) params.set('search', query.search);
  if (query.cruiseLineId) params.set('cruiseLineId', query.cruiseLineId);
  if (query.shipId) params.set('shipId', query.shipId);
  if (query.regionId) params.set('regionId', query.regionId);
  if (query.specialEventId) params.set('specialEventId', query.specialEventId);
  if (query.validity) params.set('validity', VALIDITY_PARAMS[query.validity]);
  if (query.createdFrom) params.set('createdFrom', query.createdFrom);
  if (query.createdTo) params.set('createdTo', query.createdTo);
  return `?${params.toString()}`;
};

/** Enlace del panel con los filtros, sin los valores por defecto. */
export const packageListHref = (basePath: string, query: PackageListQueryState): string => {
  const params = new URLSearchParams();
  if (query.tab !== 'todos') params.set(PARAMS.tab, query.tab);
  const values: [keyof typeof PARAMS, string][] = [
    ['search', query.search],
    ['cruiseLineId', query.cruiseLineId],
    ['shipId', query.shipId],
    ['regionId', query.regionId],
    ['specialEventId', query.specialEventId],
    ['validity', query.validity],
    ['createdFrom', query.createdFrom],
    ['createdTo', query.createdTo],
  ];
  for (const [key, value] of values) if (value) params.set(PARAMS[key], value);
  if (query.page > 1) params.set(PARAMS.page, String(query.page));
  const text = params.toString();
  return text ? `${basePath}?${text}` : basePath;
};

export const hasPackageListFilters = (query: PackageListQueryState): boolean =>
  Boolean(
    query.search ||
    query.cruiseLineId ||
    query.regionId ||
    query.specialEventId ||
    query.validity ||
    query.createdFrom ||
    query.createdTo,
  );
