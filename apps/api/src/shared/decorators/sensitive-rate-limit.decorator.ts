import { SetMetadata } from '@nestjs/common';

export const SENSITIVE_RATE_LIMIT_KEY = 'sensitiveRateLimit';

/**
 * RNF-06 / HU-AUT-04 · criterio 3: aplica al endpoint el límite estricto por IP
 * (LOGIN_RATE_LIMIT_PER_IP en LOGIN_LOCK_WINDOW, respuesta 429).
 * Úsalo en login, recuperación de contraseña, registro y 2FA.
 */
export const SensitiveRateLimit = (): MethodDecorator =>
  SetMetadata(SENSITIVE_RATE_LIMIT_KEY, true);
