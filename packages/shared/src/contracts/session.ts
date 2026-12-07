/**
 * Nombres de las cookies de sesión (RNF-02: cookies distintas para el panel y para clientes).
 * Las emite la API (HttpOnly, Secure, SameSite=Lax) con un identificador aleatorio de 256 bits.
 * El proxy de la web solo verifica su presencia: la sesión la valida SIEMPRE la API.
 */
export const SESSION_COOKIES = {
  admin: 'atlas_admin_sid',
  /** Reservada para la cuenta de cliente (EP-07). */
  customer: 'atlas_sid',
} as const;
