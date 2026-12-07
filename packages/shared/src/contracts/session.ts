/**
 * Nombres de las cookies de sesión del panel. Las emite la API (httpOnly, Secure, SameSite=Lax)
 * y el middleware de la web solo verifica su presencia: el permiso real lo valida siempre la API.
 */
export const SESSION_COOKIES = {
  access: 'atlas_at',
  refresh: 'atlas_rt',
} as const;
