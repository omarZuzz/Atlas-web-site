/**
 * HU-PWD-04 · Política de contraseñas común a web y API.
 * La web la usa para mostrar los requisitos en vivo; la validación definitiva la hace la API,
 * que además rechaza las contraseñas comunes (esa lista no viaja al navegador).
 */
export const PASSWORD_POLICY = {
  /** Roles internos (Admin, Agente, Vendedor). */
  minLengthInternal: 10,
  /** Clientes del sitio público. */
  minLengthCustomer: 8,
  maxLength: 128,
} as const;

export type PasswordRule = 'minLength' | 'maxLength' | 'letter' | 'number' | 'notEmail';

export interface PasswordRuleOptions {
  minLength: number;
  /** Email de la cuenta: la contraseña no puede ser igual a él. */
  email?: string;
}

/** Criterio 2: se permiten espacios y cualquier carácter; basta una letra y un número. */
const LETTER = /\p{L}/u;
const NUMBER = /\p{N}/u;

/** Estado de cada regla para la contraseña dada (`true` = se cumple). */
export const checkPasswordRules = (
  password: string,
  { minLength, email }: PasswordRuleOptions,
): Record<PasswordRule, boolean> => {
  const length = [...password].length;
  const normalizedEmail = email?.trim().toLowerCase();
  return {
    minLength: length >= minLength,
    maxLength: length <= PASSWORD_POLICY.maxLength,
    letter: LETTER.test(password),
    number: NUMBER.test(password),
    notEmail: !normalizedEmail || password.trim().toLowerCase() !== normalizedEmail,
  };
};

/** Reglas que la contraseña no cumple, en orden estable. */
export const failedPasswordRules = (
  password: string,
  options: PasswordRuleOptions,
): PasswordRule[] =>
  Object.entries(checkPasswordRules(password, options))
    .filter(([, ok]) => !ok)
    .map(([rule]) => rule as PasswordRule);

/**
 * Criterio 4: indicador de fortaleza de 0 (muy débil) a 4 (muy fuerte). Es orientativo:
 * premia el largo y la variedad de tipos de carácter.
 */
export const passwordStrength = (password: string): 0 | 1 | 2 | 3 | 4 => {
  if (!password) return 0;
  const length = [...password].length;
  const variety = [/\p{Ll}/u, /\p{Lu}/u, NUMBER, /[^\p{L}\p{N}]/u].filter((pattern) =>
    pattern.test(password),
  ).length;
  let score = 0;
  if (length >= 8) score += 1;
  if (length >= 12) score += 1;
  if (length >= 16) score += 1;
  if (variety >= 3) score += 1;
  if (variety <= 1) score -= 1;
  return Math.max(0, Math.min(4, score)) as 0 | 1 | 2 | 3 | 4;
};
