import { envSchema, type Env } from './env.schema.js';

/**
 * Valida las variables de entorno al arrancar (usado por ConfigModule).
 * El mensaje de error lista solo los nombres de las variables, nunca sus valores.
 */
export const validateEnv = (raw: Record<string, unknown>): Env => {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join('.') || '(raíz)'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Variables de entorno inválidas o faltantes:\n${problems}`);
  }
  return result.data;
};
