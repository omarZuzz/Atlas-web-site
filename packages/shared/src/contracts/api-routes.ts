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
  cronSyncExchangeRate: '/internal/cron/sync-exchange-rate',
  // TODO(modulos): packages, destinations, departures, fares, promotions, bookings...
} as const;

export type ApiRoute = (typeof ApiRoutes)[keyof typeof ApiRoutes];
