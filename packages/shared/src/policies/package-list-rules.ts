/** HU-CRU-24 · Listado de paquetes del panel. */

/** Pestañas (D-17): "Todos" no incluye la papelera. */
export const PACKAGE_LIST_TABS = ['ALL', 'PUBLISHED', 'INACTIVE', 'TRASHED'] as const;
export type PackageListTab = (typeof PACKAGE_LIST_TABS)[number];

/** Vigencia según la fecha límite de venta. */
export const PACKAGE_VALIDITY_FILTERS = ['CURRENT', 'EXPIRING', 'EXPIRED'] as const;
export type PackageValidityFilter = (typeof PACKAGE_VALIDITY_FILTERS)[number];

/** Criterio 4: alerta si la fecha límite llega en estos días o menos. */
export const PACKAGE_EXPIRING_DAYS = 7;

export const PACKAGE_LIST_PAGE_SIZE = 20;
