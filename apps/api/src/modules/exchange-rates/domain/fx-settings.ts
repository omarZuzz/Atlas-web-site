import { CLP_ROUNDINGS, type ClpRounding } from '@atlas/shared';

/** Claves `fx.*` de `system_settings` (las carga la migración `modulo_cruceros`). */
export const FX_SETTING_KEYS = {
  source: 'fx.source',
  refreshMinutes: 'fx.refresh_minutes',
  staleAlertHours: 'fx.stale_alert_hours',
  spreadPct: 'fx.spread_pct',
  rounding: 'fx.rounding',
  manualRate: 'fx.manual_rate',
} as const;

export interface FxSettings {
  refreshMinutes: number;
  staleAlertHours: number;
  spreadPct: number;
  rounding: ClpRounding;
  /** Valor manual con 4 decimales; si existe, reemplaza al automático (HU-CRU-41). */
  manualRate: string | null;
  /** Cuándo se guardó el valor manual (fecha de referencia, D-30). */
  manualRateUpdatedAt: Date | null;
}

export const FX_DEFAULTS: Omit<FxSettings, 'manualRateUpdatedAt'> = {
  refreshMinutes: 30,
  staleAlertHours: 24,
  spreadPct: 0,
  rounding: 'THOUSAND',
  manualRate: null,
};

type Stored = { value: unknown; updatedAt: Date } | undefined;

const positiveNumber = (stored: Stored, fallback: number): number => {
  const value = Number(stored?.value);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

/** Lee las claves guardadas con valores por defecto seguros si alguna falta o está mal. */
export const parseFxSettings = (settings: Map<string, Stored>): FxSettings => {
  const spread = Number(settings.get(FX_SETTING_KEYS.spreadPct)?.value);
  const rounding = settings.get(FX_SETTING_KEYS.rounding)?.value;
  const manual = settings.get(FX_SETTING_KEYS.manualRate);
  const manualValue = manual?.value;
  const manualRate =
    manualValue === null || manualValue === undefined || manualValue === ''
      ? null
      : Number(manualValue);
  const hasManual = manualRate !== null && Number.isFinite(manualRate) && manualRate > 0;

  return {
    refreshMinutes: positiveNumber(
      settings.get(FX_SETTING_KEYS.refreshMinutes),
      FX_DEFAULTS.refreshMinutes,
    ),
    staleAlertHours: positiveNumber(
      settings.get(FX_SETTING_KEYS.staleAlertHours),
      FX_DEFAULTS.staleAlertHours,
    ),
    spreadPct: Number.isFinite(spread) && spread >= 0 ? spread : FX_DEFAULTS.spreadPct,
    rounding: (CLP_ROUNDINGS as readonly unknown[]).includes(rounding)
      ? (rounding as ClpRounding)
      : FX_DEFAULTS.rounding,
    manualRate: hasManual ? manualRate.toFixed(4) : null,
    manualRateUpdatedAt: hasManual ? (manual?.updatedAt ?? null) : null,
  };
};
