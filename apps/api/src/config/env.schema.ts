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
  // ── Sesiones del panel (HU-SEG-01, HU-AUT-05). Duraciones: número + s, m, h o d.
  SESSION_IDLE_TTL_ADMIN: duration.default(1800),
  SESSION_IDLE_TTL: duration.default(3600),
  SESSION_ABSOLUTE_TTL: duration.default(43200),
  SESSION_REMEMBER_TTL: duration.default(2592000),
  // ── Bloqueo por intentos fallidos (HU-AUT-04)
  LOGIN_MAX_FAILED_ATTEMPTS: z.coerce.number().int().min(1).default(5),
  LOGIN_LOCK_WINDOW: duration.default(900),
  LOGIN_LOCK_DURATION: duration.default(900),
  /** Intentos de login por IP en la ventana LOGIN_LOCK_WINDOW (rate limit, respuesta 429). */
  LOGIN_RATE_LIMIT_PER_IP: z.coerce.number().int().min(1).default(20),
  TWO_FACTOR_ENCRYPTION_KEY: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/, 'Debe tener 64 caracteres hexadecimales (32 bytes)'),
  CORS_ORIGINS: originList,
  /**
   * Dominio de la cookie de sesión. Vacío = solo el host de la API (desarrollo).
   * En producción la API vive en api.atlastravel.cl y la web en atlastravel.cl: con
   * `atlastravel.cl` la cookie llega a ambos (la web la lee en proxy.ts y en los Server Components).
   */
  COOKIE_DOMAIN: z
    .string()
    .optional()
    .transform((value) => value?.trim().replace(/^\./, '') || undefined),
  WEB_REVALIDATE_URL: z.url(),
  REVALIDATE_SECRET: secret,
  // ── Biblioteca de archivos (HU-CRU-50). Hoy solo disco local; S3/R2 queda como decisión abierta.
  MEDIA_STORAGE_DRIVER: z.enum(['local']).default('local'),
  /** Carpeta de los archivos subidos (relativa al directorio de trabajo de la API o absoluta). */
  MEDIA_STORAGE_DIR: z.string().min(1).default('storage'),
  /** Opcional: URL base pública si los archivos se publican con un CDN o dominio propio. */
  MEDIA_PUBLIC_URL: z.url().optional(),
  // ── Tareas programadas (Cron Jobs de cPanel, D-13): encabezado X-Cron-Token.
  CRON_TOKEN: secret,
  // ── Tipo de cambio USD → CLP (HU-CRU-40). Si hay credenciales del Banco Central se usa su
  // API oficial (dólar observado); si no, mindicador.cl, que publica el mismo indicador.
  FX_API_URL: z.url().default('https://mindicador.cl/api/dolar'),
  BCCH_API_URL: z.url().default('https://si3.bcentral.cl/SieteRestWS/SieteRestWS.ashx'),
  BCCH_API_USER: z.string().min(1).optional(),
  BCCH_API_PASSWORD: z.string().min(1).optional(),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
});

export type Env = z.infer<typeof envSchema>;
