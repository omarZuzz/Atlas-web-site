import type { AuditData, AuditValue } from './audit-entry.js';

/** Texto que reemplaza a un dato sensible en la bitácora. */
export const REDACTED = '[oculto]';

/** Claves que nunca se guardan en claro: contraseñas, tokens, cookies, secretos y códigos 2FA. */
const SENSITIVE_KEY = /pass(word)?|contrase|token|cookie|secret|otp|authorization|two_?factor|2fa/i;

const redactValue = (value: AuditValue): AuditValue => {
  if (Array.isArray(value)) return value.map(redactValue);
  if (value instanceof Date || value === null || typeof value !== 'object') return value;
  return redactSensitive(value);
};

/**
 * Copia `data` reemplazando, a cualquier profundidad, los valores cuyas claves parecen
 * sensibles. Es la última barrera: los módulos no deberían enviar esos datos.
 */
export const redactSensitive = (data: AuditData): AuditData =>
  Object.fromEntries(
    Object.entries(data).map(([key, value]) => [
      key,
      SENSITIVE_KEY.test(key) && value !== undefined && value !== null
        ? REDACTED
        : redactValue(value),
    ]),
  );
