import { addDays } from './departure-rules.js';
import { isBusinessDate } from './business-date.js';

/** HU-CRU-15 · Itinerario del crucero. */
export const ITINERARY_DAY_TYPES = ['PORT', 'AT_SEA'] as const;
export type ItineraryDayType = (typeof ITINERARY_DAY_TYPES)[number];
export const ITINERARY_NOTE_MAX = 150;
export const ITINERARY_DESCRIPTION_MAX = 600;
export const ITINERARY_DAYS_MAX = 120;

/** Hora de 24 h `HH:MM`. */
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Fecha y hora local sin zona `AAAA-MM-DDTHH:MM` (vuelos, D-56). */
export const LOCAL_DATE_TIME_PATTERN = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/;

/** Días de calendario entre dos fechas, ambas incluidas (`10-01` a `17-01` → 8). */
export const daysInRange = (start: string, end: string): number | null => {
  if (!isBusinessDate(start) || !isBusinessDate(end) || end < start) return null;
  const ms = Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`);
  return Math.round(ms / 86_400_000) + 1;
};

/**
 * HU-CRU-15 · criterio 2: fecha y día de la semana de cada día (día 1 = zarpe). Trabaja con fechas
 * de calendario (sin horas), así que no hay desfase por UTC ni por el horario de verano de
 * Santiago. `weekday`: 0 = domingo … 6 = sábado.
 */
export const itineraryDates = (
  departureDate: string,
  days: number,
): { dayNumber: number; date: string; weekday: number }[] =>
  Array.from({ length: days }, (_, index) => {
    const date = addDays(departureDate, index);
    return { dayNumber: index + 1, date, weekday: new Date(`${date}T12:00:00Z`).getUTCDay() };
  });

/** HU-CRU-15 · criterio 4 (se exige al enviar a aprobación, módulo 07). */
export const itineraryEndsInPorts = (days: readonly { dayType: ItineraryDayType }[]): boolean =>
  days.length > 0 && days[0]!.dayType === 'PORT' && days[days.length - 1]!.dayType === 'PORT';

// ─── HU-CRU-16 y HU-CRU-17 · Vuelos, hotel y traslados (paso 4, D-56) ───

/** Un bloque Ida y uno Regreso por paquete, escritos a mano y solo informativos. */
export const FLIGHT_SEGMENT_TYPES = ['OUTBOUND', 'RETURN'] as const;
export type FlightSegmentType = (typeof FLIGHT_SEGMENT_TYPES)[number];
export const AIRLINE_NAME_MAX = 80;

export const HOTEL_STAY_TIMINGS = ['PRE_CRUISE', 'POST_CRUISE'] as const;
export type HotelStayTiming = (typeof HOTEL_STAY_TIMINGS)[number];
export const HOTEL_NAME_MAX = 150;
export const HOTEL_CITY_MAX = 100;
export const HOTEL_BOARD_BASIS_MAX = 100;
export const HOTEL_STAYS_MAX = 10;

export const TRANSFER_ROUTE_MAX = 255;
export const TRANSFERS_MAX = 10;

/** Noches de hotel (salida − entrada). */
export const hotelNights = (checkIn: string, checkOut: string): number | null => {
  const days = daysInRange(checkIn, checkOut);
  return days === null || days < 2 ? null : days - 1;
};

/** HU-CRU-17 · criterio 2: el hotel pre crucero debe terminar el día del zarpe. */
export const preCruiseMismatch = (checkOut: string, departureDate: string): boolean =>
  checkOut !== departureDate;
