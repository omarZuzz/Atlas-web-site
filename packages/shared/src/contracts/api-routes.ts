/**
 * Rutas de la API relativas a `NEXT_PUBLIC_API_URL` (que ya incluye el prefijo, p. ej. `/api/v1`).
 * Agrega aquí cada endpoint nuevo para que web y api compartan el mismo contrato.
 */
export const ApiRoutes = {
  health: '/health',
  // TODO(modulos): auth, packages, destinations, departures, fares, promotions, bookings...
} as const;

export type ApiRoute = (typeof ApiRoutes)[keyof typeof ApiRoutes];
