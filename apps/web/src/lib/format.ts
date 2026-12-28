import { BUSINESS_TIME_ZONE } from '@atlas/shared';

const usd = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 });
const clp = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 });
const rate = new Intl.NumberFormat('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Zona horaria de negocio (de `@atlas/shared`): fechas en UTC, mostradas en hora de Santiago. */
export { BUSINESS_TIME_ZONE };

/** Formato de moneda del sitio: `$1.048 USD`. */
export const formatUsd = (value: number): string => `$${usd.format(value)} USD`;

/** Pesos chilenos: `$775.000 CLP` (HU-CRU-14). */
export const formatClp = (value: number): string => `$${clp.format(value)} CLP`;

/** Valor del dólar en pesos, con dos decimales: `$950,12`. Recibe el texto decimal de la API. */
export const formatExchangeRate = (value: string): string => `$${rate.format(Number(value))}`;

const dateTimeParts = new Intl.DateTimeFormat('es-CL', {
  timeZone: BUSINESS_TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

type DateParts = Record<'day' | 'month' | 'year' | 'hour' | 'minute', string>;

const partsOf = (value: string | Date): DateParts =>
  Object.fromEntries(
    dateTimeParts.formatToParts(new Date(value)).map((part) => [part.type, part.value]),
  ) as DateParts;

/** `09/12/2026 15:30` en hora de Santiago. */
export const formatDateTime = (value: string | Date): string => {
  const p = partsOf(value);
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`;
};

/** `09/12 15:30` en hora de Santiago (nota del tipo de cambio en el panel, HU-CRU-14). */
export const formatShortDateTime = (value: string | Date): string => {
  const p = partsOf(value);
  return `${p.day}/${p.month} ${p.hour}:${p.minute}`;
};

/** `09/12/2026` en hora de Santiago (nota del CLP en la ficha pública, HU-CRU-14). */
export const formatDate = (value: string | Date): string => {
  const p = partsOf(value);
  return `${p.day}/${p.month}/${p.year}`;
};

/** Fecha de calendario `AAAA-MM-DD` (ya en hora de Chile) como `dd/mm/aaaa`. */
export const formatCalendarDate = (value: string): string => {
  const [year, month, day] = value.split('-');
  return `${day}/${month}/${year}`;
};

const monthName = new Intl.DateTimeFormat('es-CL', { month: 'long', timeZone: 'UTC' });

/** `2027-01` → `Enero 2027` (filtros del sitio público). */
export const formatMonth = (month: string): string => {
  const name = monthName.format(new Date(`${month}-01T12:00:00Z`));
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${month.slice(0, 4)}`;
};

const longDate = new Intl.DateTimeFormat('es-CL', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Fecha de calendario `AAAA-MM-DD` como `10 de enero de 2027`. */
export const formatLongDate = (value: string): string =>
  longDate.format(new Date(`${value}T12:00:00Z`));
