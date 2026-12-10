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
  cronSyncExchangeRate: '/internal/cron/sync-exchange-rate',
  // TODO(modulos): packages, destinations, departures, fares, promotions, bookings...
} as const;

export type ApiRoute = (typeof ApiRoutes)[keyof typeof ApiRoutes];
