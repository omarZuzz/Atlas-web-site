import { toClp, type CurrentExchangeRate } from '@atlas/shared';

/** Monto en USD tal como llega de la API (texto decimal) o de los datos de ejemplo. */
export type UsdAmount = string | number;

/**
 * HU-CRU-14 · criterio 3: equivalente en CLP, o `null` si no hay tipo de cambio válido o el monto
 * no es válido. Nunca devuelve un CLP de 0 por falta de dólar.
 */
export const clpFor = (usd: UsdAmount, current: CurrentExchangeRate | null): number | null => {
  if (!current) return null;
  try {
    return toClp(usd, current);
  } catch {
    return null;
  }
};

/** Monedas que se pueden elegir en el sitio público. */
export const CURRENCIES = ['USD', 'CLP'] as const;
export type Currency = (typeof CURRENCIES)[number];
