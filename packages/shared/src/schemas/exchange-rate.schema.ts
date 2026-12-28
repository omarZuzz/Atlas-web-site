import { z } from 'zod';
import { CLP_ROUNDINGS } from '../policies/exchange-rate.js';
import { paginatedResponseSchema } from './pagination.schema.js';

export const clpRoundingSchema = z.enum(CLP_ROUNDINGS);

/**
 * Tipo de cambio vigente y cómo se convierte a CLP (HU-CRU-14). `null` si no hay un valor válido:
 * en ese caso se muestra solo USD.
 */
export const currentExchangeRateSchema = z.object({
  /** Pesos por dólar, texto decimal (p. ej. `'950.1234'`). */
  rate: z.string(),
  spreadPct: z.number(),
  rounding: clpRoundingSchema,
  /** Fecha de referencia (ISO, UTC): la del indicador o, si es manual, la de cuando se guardó. */
  referenceAt: z.string(),
  source: z.string(),
  /** HU-CRU-41 · criterio 4: el panel avisa que hay un valor manual activo. */
  isManual: z.boolean(),
});

export type CurrentExchangeRate = z.infer<typeof currentExchangeRateSchema>;

/** GET /exchange-rate/current (público) */
export const exchangeRateCurrentResponseSchema = z.object({
  current: currentExchangeRateSchema.nullable(),
});

export type ExchangeRateCurrentResponse = z.infer<typeof exchangeRateCurrentResponseSchema>;

/** Un intento de sincronización (HU-CRU-40 · criterio 5). */
export const exchangeRateHistoryItemSchema = z.object({
  id: z.string(),
  rate: z.string().nullable(),
  source: z.string(),
  observedAt: z.string().nullable(),
  fetchedAt: z.string(),
  isValid: z.boolean(),
  errorMessage: z.string().nullable(),
});

export type ExchangeRateHistoryItem = z.infer<typeof exchangeRateHistoryItemSchema>;

/** GET /admin/exchange-rates/history */
export const exchangeRateHistoryResponseSchema = paginatedResponseSchema(
  exchangeRateHistoryItemSchema,
);

export type ExchangeRateHistoryResponse = z.infer<typeof exchangeRateHistoryResponseSchema>;

/** POST /internal/cron/sync-exchange-rate */
export const syncExchangeRateResponseSchema = z.object({
  /** `skipped`: el último intento es más reciente que `fx.refresh_minutes`. */
  status: z.enum(['valid', 'invalid', 'skipped']),
  rate: z.string().nullable(),
  source: z.string().nullable(),
  error: z.string().nullable(),
  /** Avisos FX_STALE creados en esta ejecución (0 si ya se avisó hoy). */
  staleAlerts: z.number().int(),
});

export type SyncExchangeRateResponse = z.infer<typeof syncExchangeRateResponseSchema>;

/** Configuración del cálculo en CLP (HU-CRU-41). */
export const exchangeSettingsSchema = z.object({
  spreadPct: z.number(),
  rounding: clpRoundingSchema,
  /** Valor manual (texto decimal) o null si se usa el automático. */
  manualRate: z.string().nullable(),
  /** Tipo de cambio vigente con esta configuración (null si no hay ninguno válido). */
  current: currentExchangeRateSchema.nullable(),
});

export type ExchangeSettings = z.infer<typeof exchangeSettingsSchema>;

/** PUT /admin/settings/exchange */
export interface UpdateExchangeSettingsRequest {
  spreadPct: number;
  rounding: z.infer<typeof clpRoundingSchema>;
  manualRate: number | null;
}
