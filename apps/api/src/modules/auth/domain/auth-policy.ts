/**
 * Parámetros de sesión y bloqueo (HU-SEG-01, HU-AUT-04, HU-AUT-05). Vienen de variables de entorno.
 * Todas las duraciones están en segundos.
 */
export interface AuthPolicy {
  idleTtlAdmin: number;
  idleTtl: number;
  absoluteTtl: number;
  rememberTtl: number;
  maxFailedAttempts: number;
  lockWindow: number;
  lockDuration: number;
}

export const AUTH_POLICY = Symbol('AUTH_POLICY');
