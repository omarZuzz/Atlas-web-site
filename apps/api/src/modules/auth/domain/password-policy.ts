import { failedPasswordRules, PASSWORD_POLICY, type PasswordRule } from '@atlas/shared';
import { COMMON_PASSWORDS } from './common-passwords.js';

const COMMON = new Set(COMMON_PASSWORDS);

export type PasswordViolation = PasswordRule | 'common';

/**
 * HU-PWD-04: reglas que incumple una nueva contraseña de un usuario interno.
 * Suma a las reglas compartidas la lista de contraseñas comunes, que solo vive en la API.
 */
export const internalPasswordViolations = (
  password: string,
  email: string,
): PasswordViolation[] => {
  const violations: PasswordViolation[] = failedPasswordRules(password, {
    minLength: PASSWORD_POLICY.minLengthInternal,
    email,
  });
  if (COMMON.has(password.trim().toLowerCase())) violations.push('common');
  return violations;
};
