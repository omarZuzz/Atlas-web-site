export type LoginAttemptReason = 'invalid_credentials' | 'locked' | 'manual_unlock';

export interface LoginAttempt {
  email: string;
  ip: string | null;
  userAgent: string | null;
  success: boolean;
  reason: LoginAttemptReason | null;
}

export interface LoginAttemptRepository {
  record(attempt: LoginAttempt): Promise<void>;
  /**
   * Fechas de los intentos fallidos por credenciales para un email desde `since`,
   * sin contar los anteriores al último intento exitoso (HU-AUT-04 · criterio 4).
   */
  findRecentFailures(email: string, since: Date): Promise<Date[]>;
}

export const LOGIN_ATTEMPT_REPOSITORY = Symbol('LOGIN_ATTEMPT_REPOSITORY');

/**
 * Bloqueo por email (HU-AUT-04): con N fallos dentro de la ventana, el email queda bloqueado
 * desde el último fallo durante `lockDuration` segundos. Aplica aunque el email no exista,
 * para no revelar qué cuentas existen.
 */
export const computeLockedUntil = (
  failures: Date[],
  maxFailedAttempts: number,
  lockDuration: number,
  now: Date,
): Date | null => {
  if (failures.length < maxFailedAttempts) return null;
  const latest = Math.max(...failures.map((date) => date.getTime()));
  const lockedUntil = new Date(latest + lockDuration * 1000);
  return lockedUntil.getTime() > now.getTime() ? lockedUntil : null;
};
