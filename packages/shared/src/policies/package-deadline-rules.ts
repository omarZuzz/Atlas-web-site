import { toBusinessDate } from './business-date.js';
import { addDays } from './departure-rules.js';
import { PACKAGE_EXPIRING_DAYS } from './package-list-rules.js';

/** HU-CRU-30 · Valores por defecto de `packages.default_deadline_days` y `..._time`. */
export const DEFAULT_DEADLINE_DAYS = 30;
export const DEFAULT_DEADLINE_TIME = '23:59';
/** Hora con la que se propone la fecha límite igual a la última salida. */
export const LAST_DEPARTURE_DEADLINE_TIME = '23:59';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Días configurados antes de la primera salida (entero ≥ 0); si no es válido, 30. */
export const deadlineDaysSetting = (value: unknown): number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0
    ? value
    : DEFAULT_DEADLINE_DAYS;

/** Hora configurada `HH:mm`; si no es válida, 23:59. */
export const deadlineTimeSetting = (value: unknown): string =>
  typeof value === 'string' && TIME_PATTERN.test(value) ? value : DEFAULT_DEADLINE_TIME;

/** HU-CRU-30 · criterio 2: N días antes de la primera salida, a la hora configurada (Santiago). */
export const suggestedDeadline = (firstDeparture: string, days: number, time: string): string =>
  `${addDays(firstDeparture, -days)}T${time}`;

/** HU-CRU-30 · criterio 1: la fecha límite más tardía que se propone (el día de la última salida). */
export const latestDeadline = (lastDeparture: string): string =>
  `${lastDeparture}T${LAST_DEPARTURE_DEADLINE_TIME}`;

/** Lo mínimo del paquete para decidir si se ve en el sitio. */
export interface PubliclyVisibleInput {
  status: string;
  saleDeadlineAt: Date | null;
  departures: readonly {
    departureDate: string;
    status: string;
    saleClosesAt: Date | null;
  }[];
}

/** Una salida se vende si está activa, no zarpó (Santiago) y no cerró su venta. */
export const isDepartureOnSale = (
  departure: PubliclyVisibleInput['departures'][number],
  now: Date,
): boolean =>
  departure.status === 'ACTIVE' &&
  departure.departureDate >= toBusinessDate(now) &&
  (departure.saleClosesAt === null || departure.saleClosesAt > now);

/**
 * HU-CRU-31 · criterio 6: si el paquete se ve en el sitio ahora mismo. Es la misma regla que aplica la tarea
 * `expire-packages` y la usará la ficha pública, para no mostrar un vencido entre dos ejecuciones.
 */
export const isPubliclyVisible = (pkg: PubliclyVisibleInput, now: Date): boolean =>
  pkg.status === 'PUBLISHED' &&
  pkg.saleDeadlineAt !== null &&
  pkg.saleDeadlineAt > now &&
  pkg.departures.some((departure) => isDepartureOnSale(departure, now));

/** HU-CRU-32 (D-72): Publicado cuya fecha límite llega en 7 días o menos. */
export const isExpiringSoon = (
  pkg: { status: string; saleDeadlineAt: Date | null },
  now: Date,
): boolean =>
  pkg.status === 'PUBLISHED' &&
  pkg.saleDeadlineAt !== null &&
  pkg.saleDeadlineAt > now &&
  pkg.saleDeadlineAt.getTime() <= now.getTime() + PACKAGE_EXPIRING_DAYS * 86_400_000;
