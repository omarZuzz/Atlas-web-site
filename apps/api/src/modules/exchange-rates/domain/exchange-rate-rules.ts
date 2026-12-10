import { EXCHANGE_RATE_RANGE } from '@atlas/shared';

export type ParsedRate = { ok: true; rate: string } | { ok: false; error: string };

const NUMERIC = /^\d+(\.\d+)?$/;

/**
 * HU-CRU-40 · criterio 3: el valor debe ser numérico y estar entre 500 y 2.000.
 * Acepta número o texto (con coma o punto decimal). Devuelve el valor con 4 decimales.
 */
export const parseExchangeRate = (value: unknown): ParsedRate => {
  const text =
    typeof value === 'number'
      ? String(value)
      : typeof value === 'string'
        ? value.trim().replace(',', '.')
        : '';
  if (!NUMERIC.test(text)) {
    return { ok: false, error: `La fuente respondió un valor no numérico: ${String(value)}` };
  }
  const number = Number(text);
  if (number < EXCHANGE_RATE_RANGE.min || number > EXCHANGE_RATE_RANGE.max) {
    return {
      ok: false,
      error: `Valor fuera de rango: ${text} (debe estar entre ${EXCHANGE_RATE_RANGE.min} y ${EXCHANGE_RATE_RANGE.max})`,
    };
  }
  return { ok: true, rate: number.toFixed(4) };
};

/** HU-CRU-40 · criterio 4: el último valor válido es más antiguo que el umbral (o no hay ninguno). */
export const isStale = (lastValidAt: Date | null, staleAlertHours: number, now: Date): boolean =>
  !lastValidAt || now.getTime() - lastValidAt.getTime() > staleAlertHours * 3_600_000;

const SANTIAGO_DAY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Santiago',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Día de negocio (America/Santiago) en `aaaa-mm-dd`, para avisar una vez por día. */
export const businessDay = (date: Date): string => SANTIAGO_DAY.format(date);
