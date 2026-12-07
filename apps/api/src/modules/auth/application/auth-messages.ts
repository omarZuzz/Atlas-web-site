/** Mensajes de error de autenticación (RNF-09: en español). Genéricos para no revelar qué falló. */
export const AUTH_MESSAGES = {
  // HU-AUT-01 · criterios 2 y 3
  invalidCredentials: 'Email o contraseña incorrectos.',
  // HU-AUT-04 · criterio 2
  locked: 'Demasiados intentos. Intenta de nuevo en unos minutos.',
  sessionRequired: 'Sesión requerida',
  sessionExpired: 'Tu sesión expiró. Ingresa nuevamente.',
} as const;
