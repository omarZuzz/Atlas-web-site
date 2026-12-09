import { PASSWORD_POLICY } from '@atlas/shared';
import type { PasswordViolation } from '../domain/password-policy.js';

/** Mensajes de error de autenticación (RNF-09: en español). Genéricos para no revelar qué falló. */
export const AUTH_MESSAGES = {
  // HU-AUT-01 · criterios 2 y 3
  invalidCredentials: 'Email o contraseña incorrectos.',
  // HU-AUT-04 · criterio 2
  locked: 'Demasiados intentos. Intenta de nuevo en unos minutos.',
  sessionRequired: 'Sesión requerida',
  sessionExpired: 'Tu sesión expiró. Ingresa nuevamente.',
  // HU-PWD-02
  passwordChangeRequired: 'Debes cambiar tu contraseña antes de continuar.',
  samePassword: 'La nueva contraseña debe ser distinta de la actual.',
  currentPasswordRequired: 'Ingresa tu contraseña actual.',
  currentPasswordInvalid: 'La contraseña actual no es correcta.',
} as const;

/** HU-PWD-04: un mensaje por regla incumplida. */
export const PASSWORD_VIOLATION_MESSAGES: Record<PasswordViolation, string> = {
  minLength: `La contraseña debe tener al menos ${PASSWORD_POLICY.minLengthInternal} caracteres.`,
  maxLength: `La contraseña no puede superar los ${PASSWORD_POLICY.maxLength} caracteres.`,
  letter: 'La contraseña debe incluir al menos una letra.',
  number: 'La contraseña debe incluir al menos un número.',
  notEmail: 'La contraseña no puede ser igual a tu correo.',
  common: 'Esa contraseña es muy común. Elige otra más difícil de adivinar.',
};
