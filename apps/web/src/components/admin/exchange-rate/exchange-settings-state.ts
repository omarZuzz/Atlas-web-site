import {
  EXCHANGE_RATE_RANGE,
  SPREAD_PCT_RANGE,
  toClp,
  type ClpRounding,
  type ExchangeSettings,
  type UpdateExchangeSettingsRequest,
} from '@atlas/shared';

/** Monto de ejemplo para la vista previa (USD por persona). */
export const PREVIEW_USD = '799';

/** Lo que el formulario edita, como texto tal cual lo escribe la persona. */
export interface ExchangeSettingsDraft {
  spreadPct: string;
  rounding: ClpRounding;
  manualEnabled: boolean;
  manualRate: string;
}

export type ExchangeSettingsField = 'spreadPct' | 'manualRate';
export type ExchangeSettingsErrors = Partial<
  Record<ExchangeSettingsField, 'required' | 'decimals' | 'range'>
>;

const trimZeros = (value: string): string =>
  value.includes('.') ? value.replace(/0+$/, '').replace(/\.$/, '') : value;

export const toDraft = (settings: ExchangeSettings): ExchangeSettingsDraft => ({
  spreadPct: String(settings.spreadPct).replace('.', ','),
  rounding: settings.rounding,
  manualEnabled: settings.manualRate !== null,
  manualRate: settings.manualRate ? trimZeros(settings.manualRate).replace('.', ',') : '',
});

/** Texto decimal normalizado (`'1,5'` → `'1.5'`) o `null` si no es un número válido. */
const normalize = (value: string): string | null => {
  const text = value.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(text) ? text : null;
};

const decimalsOf = (text: string): number => text.split('.')[1]?.length ?? 0;

const check = (
  value: string,
  maxDecimals: number,
  range: { min: number; max: number },
): 'required' | 'decimals' | 'range' | null => {
  const text = normalize(value);
  if (text === null) return 'required';
  if (decimalsOf(text) > maxDecimals) return 'decimals';
  const number = Number(text);
  return number < range.min || number > range.max ? 'range' : null;
};

/** Las mismas reglas del DTO de la API, para avisar antes de enviar. */
export const validateDraft = (draft: ExchangeSettingsDraft): ExchangeSettingsErrors => {
  const errors: ExchangeSettingsErrors = {};
  const spread = check(draft.spreadPct, 2, SPREAD_PCT_RANGE);
  if (spread) errors.spreadPct = spread;
  if (draft.manualEnabled) {
    const manual = check(draft.manualRate, 4, EXCHANGE_RATE_RANGE);
    if (manual) errors.manualRate = manual;
  }
  return errors;
};

export const toRequest = (draft: ExchangeSettingsDraft): UpdateExchangeSettingsRequest => ({
  spreadPct: Number(normalize(draft.spreadPct)),
  rounding: draft.rounding,
  manualRate: draft.manualEnabled ? Number(normalize(draft.manualRate)) : null,
});

export const isDirty = (settings: ExchangeSettings, draft: ExchangeSettingsDraft): boolean => {
  const saved = toDraft(settings);
  if (saved.rounding !== draft.rounding || saved.manualEnabled !== draft.manualEnabled) return true;
  if (normalize(saved.spreadPct) !== normalize(draft.spreadPct)) return true;
  return (
    draft.manualEnabled &&
    Number(normalize(saved.manualRate)) !== Number(normalize(draft.manualRate))
  );
};

export interface ExchangePreview {
  rate: string;
  clp: number;
}

/**
 * Vista previa con lo que hay en el formulario: el valor manual si está activo y es válido; si no,
 * el automático vigente. `null` si no hay ningún valor con qué calcular o el margen no es válido.
 */
export const previewFor = (
  settings: ExchangeSettings,
  draft: ExchangeSettingsDraft,
): ExchangePreview | null => {
  const errors = validateDraft(draft);
  if (errors.spreadPct) return null;
  const automatic = settings.current && !settings.current.isManual ? settings.current.rate : null;
  const rate = draft.manualEnabled
    ? errors.manualRate
      ? null
      : normalize(draft.manualRate)
    : automatic; // con el manual activo no se conoce el automático: se ve al guardar
  if (!rate) return null;
  const spreadPct = normalize(draft.spreadPct) ?? '0';
  return { rate, clp: toClp(PREVIEW_USD, { rate, spreadPct, rounding: draft.rounding }) };
};
