import { z } from 'zod';

const DURATION_REGEX = /^(\d+)([smhd])$/;
const DURATION_UNIT_SECONDS: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };

/** Convierte `15m`, `7d`, etc. a segundos. */
export const durationToSeconds = (value: string): number => {
  const match = DURATION_REGEX.exec(value);
  if (!match?.[1] || !match[2]) {
    throw new Error(`Duración inválida: ${value}`);
  }
  return Number(match[1]) * (DURATION_UNIT_SECONDS[match[2]] ?? 0);
};

const duration = z
  .string()
  .regex(DURATION_REGEX, 'Usa un número seguido de s, m, h o d (p. ej. 15m)')
  .transform(durationToSeconds);

const secret = z.string().min(32, 'Debe tener al menos 32 caracteres');

const originList = z
  .string()
  .default('')
  .transform((value) =>
    value
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  )
  .pipe(z.array(z.url()));

/** Variables de entorno de la API. Si alguna falta o es inválida, la app no arranca. */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),
  API_PREFIX: z
    .string()
    .default('api/v1')
    .transform((value) => value.replace(/^\/+|\/+$/g, '')),
  DATABASE_URL: z
    .string()
    .regex(/^mysql:\/\/.+/, 'Debe ser una URL mysql://usuario:clave@host:puerto/base'),
  JWT_ACCESS_SECRET: secret,
  JWT_REFRESH_SECRET: secret,
  JWT_ACCESS_TTL: duration.default(900),
  JWT_REFRESH_TTL: duration.default(604800),
  TWO_FACTOR_ENCRYPTION_KEY: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/, 'Debe tener 64 caracteres hexadecimales (32 bytes)'),
  CORS_ORIGINS: originList,
  WEB_REVALIDATE_URL: z.url(),
  REVALIDATE_SECRET: secret,
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
});

export type Env = z.infer<typeof envSchema>;
