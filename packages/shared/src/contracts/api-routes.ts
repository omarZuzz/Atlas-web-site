/**
 * Rutas de la API relativas a `NEXT_PUBLIC_API_URL` (que ya incluye el prefijo, p. ej. `/api/v1`).
 * Agrega aquí cada endpoint nuevo para que web y api compartan el mismo contrato.
 */
export const ApiRoutes = {
  health: '/health',
  adminAuthLogin: '/admin/auth/login',
  adminAuthLogout: '/admin/auth/logout',
  adminAuthMe: '/admin/auth/me',
  adminAuthChangePassword: '/admin/auth/change-password',
  /** HU-CRU-51: GET matriz de permisos por rol; PUT reemplaza los permisos de un rol. */
  adminRolePermissions: '/admin/roles/permissions',
  /** HU-CRU-50: POST subir (multipart), GET listar; `/admin/media/:id` PATCH y DELETE. */
  adminMedia: '/admin/media',
  // Tipo de cambio (HU-CRU-40, HU-CRU-41, HU-CRU-14)
  exchangeRateCurrent: '/exchange-rate/current',
  adminExchangeRateHistory: '/admin/exchange-rates/history',
  adminExchangeSettings: '/admin/settings/exchange',
  /** HU-CRU-09: listado, POST; `/:id` GET, PUT, DELETE; `/:id/active` PATCH. */
  adminRegions: '/admin/regions',
  /** HU-CRU-09: regiones activas para el selector del paquete. */
  adminRegionOptions: '/admin/regions/options',
  /** HU-CRU-09: PUT con todos los ids en el orden nuevo. */
  adminRegionOrder: '/admin/regions/order',
  adminSpecialEvents: '/admin/special-events',
  /** HU-CRU-09: eventos activos y no vencidos para el selector del paquete. */
  adminSpecialEventOptions: '/admin/special-events/options',
  /**
   * HU-CRU-01: listado, POST; `/:id` GET, PUT, DELETE; `/:id/active` PATCH;
   * `/:id/cancellation-policies` GET, POST y `/:id/cancellation-policies/:policyId` PUT, DELETE.
   * D-35: `/:id/inclusions` GET (también para editores de paquetes) y PUT con la lista completa.
   */
  adminCruiseLines: '/admin/cruise-lines',
  /** HU-CRU-01 · criterio 4: navieras activas para el selector de barcos. */
  adminCruiseLineOptions: '/admin/cruise-lines/options',
  /**
   * HU-CRU-02: listado (`?cruiseLineId=`), POST; `/:id` GET, PUT, DELETE; `/:id/active` PATCH.
   * HU-CRU-03: `/:id/cabin-categories` GET, POST; `.../order` PUT;
   * `.../:categoryId` PUT, DELETE; `.../:categoryId/active` PATCH.
   */
  adminShips: '/admin/ships',
  /** D-36: barcos activos con al menos una categoría activa (`?cruiseLineId=`). */
  adminShipOptions: '/admin/ships/options',
  /** HU-CRU-20: tarjetas de "Lo mejor del viaje" (biblioteca con `?search=`). */
  adminHighlightCards: '/admin/highlight-cards',
  /** HU-CRU-10 · criterio 1: `/admin/ships/:id/preview` para el formulario del paquete. */
  /** HU-CRU-04: listado, POST; `/:id` GET, PUT, DELETE; `/:id/active` PATCH. */
  adminPorts: '/admin/ports',
  /** Sugerencias del buscador (`?search=`): activos, sin distinguir mayúsculas ni tildes. */
  adminPortOptions: '/admin/ports/options',
  /** HU-CRU-07: listado, POST; `/:id` GET, PUT, DELETE; `/:id/active` PATCH. */
  adminInclusionItems: '/admin/inclusion-items',
  /** Ítems activos para el paquete (también con `packages.create` o `packages.edit`). */
  adminInclusionItemOptions: '/admin/inclusion-items/options',
  /** Criterio 3: crear desde el paquete con `packages.create` o `packages.edit`. */
  adminInclusionItemQuick: '/admin/inclusion-items/quick',
  /** HU-CRU-08 · D-44: GET y PUT de la única plantilla general de condiciones. */
  adminConditionTemplate: '/admin/condition-template',
  /**
   * HU-CRU-10: listado, POST; `/:id` GET; `/:id/general` PUT (con `updatedAt`, 409 si cambió).
   */
  adminPackages: '/admin/packages',
  /** `?slug=&excludeId=`: si está libre y el primero libre (`-2`, `-3`…). */
  adminPackageSlugCheck: '/admin/packages/slug-check',
  /**
   * HU-CRU-54 · Importar cruceros desde Excel: POST multipart (`file`, `mode`) responde el informe;
   * `/template` GET descarga la plantilla vacía.
   */
  adminPackageImport: '/admin/packages/import',
  adminPackageImportTemplate: '/admin/packages/import/template',
  /** HU-CRU-28 · Vaciar la papelera (`packages.purge`). */
  adminPackageTrashEmpty: '/admin/packages/trash/empty',
  /** HU-CRU-53 · Bandeja de avisos de quien tiene la sesión. */
  adminNotifications: '/admin/notifications',
  adminNotificationsUnreadCount: '/admin/notifications/unread-count',
  /**
   * Sitio público (D-77), sin sesión: listado de publicados con filtros (`?region=&month=`…).
   * `/packages/:slug`: ficha pública o el slug nuevo si cambió.
   */
  publicPackages: '/packages',
  /** Regiones, meses y navieras con paquetes a la venta y su contador. */
  publicPackageFilters: '/packages/filters',
  /**
   * D-93 · Pre-reservas: POST público desde la ficha; en el panel, listado (`?status=&search=`) y
   * `/:id/status` PATCH para cambiar el estado.
   */
  publicBookingRequests: '/booking-requests',
  adminBookingRequests: '/admin/booking-requests',
  cronSyncExchangeRate: '/internal/cron/sync-exchange-rate',
  cronPurgeTrash: '/internal/cron/purge-trash',
  cronExpirePackages: '/internal/cron/expire-packages',
  // TODO(modulos): destinations, departures, fares, promotions, bookings...
} as const;

export type ApiRoute = (typeof ApiRoutes)[keyof typeof ApiRoutes];
