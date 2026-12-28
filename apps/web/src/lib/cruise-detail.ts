import type { PublicImage, PublicPackageDetail } from '@atlas/shared';

/**
 * Reglas de presentación de la ficha del crucero (parte 5, D-82). Fechas de calendario
 * `AAAA-MM-DD` (ya en hora de Chile): se calculan en UTC para que no se corran de día.
 */

type Departure = PublicPackageDetail['departures'][number];
type Fare = PublicPackageDetail['fares'][number];
type HotelStay = PublicPackageDetail['hotelStays'][number];
type Flight = PublicPackageDetail['flights'][number];
type Tier = PublicPackageDetail['cancellationTiers'][number];

const toUtc = (date: string) => new Date(`${date}T12:00:00Z`);
const pad = (n: number) => String(n).padStart(2, '0');

const weekday = new Intl.DateTimeFormat('es-CL', { weekday: 'long', timeZone: 'UTC' });
const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;
/** `10 de enero` (Intl en Node da `10-enero` con es-CL). */
const dayMonth = { format: (d: Date) => `${pad(d.getUTCDate())} de ${MONTHS[d.getUTCMonth()]}` };
const shortDate = new Intl.DateTimeFormat('es-CL', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Suma días a una fecha `AAAA-MM-DD`. */
export const addDays = (date: string, days: number): string => {
  const d = toUtc(date);
  d.setUTCDate(d.getUTCDate() + days);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};

/**
 * HU-CRU-15 · criterio 2: el día 1 es la fecha de zarpe; cada día muestra su fecha y día de la
 * semana (`domingo 10/01/2027`).
 */
export const itineraryDate = (departureDate: string, dayNumber: number): string => {
  const date = addDays(departureDate, dayNumber - 1);
  const [year, month, day] = date.split('-');
  return `${weekday.format(toUtc(date))} ${day}/${month}/${year}`;
};

type ItineraryDay = PublicPackageDetail['itineraryDays'][number];

/** Una pestaña del itinerario: uno o varios días seguidos en el mismo lugar. */
export interface ItineraryStop {
  firstDay: number;
  lastDay: number;
  days: ItineraryDay[];
}

const stopKey = (day: ItineraryDay) =>
  day.dayType === 'AT_SEA' || !day.port ? 'AT_SEA' : `PORT:${day.port.name}`;

/**
 * Agrupa los días seguidos en el mismo puerto o en navegación ("Día 05 - 06"), para que el
 * itinerario horizontal no repita pestañas con el mismo lugar.
 */
export const groupItineraryDays = (days: ItineraryDay[]): ItineraryStop[] => {
  const stops: ItineraryStop[] = [];
  for (const day of days) {
    const last = stops.at(-1);
    const previous = last?.days.at(-1);
    if (
      last &&
      previous &&
      stopKey(previous) === stopKey(day) &&
      day.dayNumber === last.lastDay + 1
    ) {
      last.days.push(day);
      last.lastDay = day.dayNumber;
    } else {
      stops.push({ firstDay: day.dayNumber, lastDay: day.dayNumber, days: [day] });
    }
  }
  return stops;
};

/** `10 ene 2027` para la lista de salidas. */
export const formatShortDate = (date: string): string =>
  shortDate.format(toUtc(date)).replace(/\./g, '');

/** HU-CRU-16 · criterio 2: el vuelo llega al día siguiente si la hora de llegada es menor. */
export const arrivesNextDay = (flight: Pick<Flight, 'departsAtLocal' | 'arrivalTime'>): boolean => {
  if (!flight.arrivalTime) return false;
  const departure = flight.departsAtLocal.slice(11, 16);
  return flight.arrivalTime < departure;
};

/**
 * HU-CRU-17 · criterio 1: "1 noche pre-crucero en el Doral Inn, Miami, del 09 al 10 de enero".
 */
export const hotelStayLabel = (stay: HotelStay): string => {
  const nights = Math.round(
    (toUtc(stay.checkOutDate).getTime() - toUtc(stay.checkInDate).getTime()) / 86_400_000,
  );
  const when = stay.timing === 'PRE_CRUISE' ? 'pre-crucero' : 'post-crucero';
  const place = stay.city ? `${stay.hotelName}, ${stay.city}` : stay.hotelName;
  const from = toUtc(stay.checkInDate);
  const to = toUtc(stay.checkOutDate);
  const sameMonth = from.getUTCMonth() === to.getUTCMonth();
  const range = sameMonth
    ? `del ${pad(from.getUTCDate())} al ${dayMonth.format(to)}`
    : `del ${dayMonth.format(from)} al ${dayMonth.format(to)}`;
  return `${nights} ${nights === 1 ? 'noche' : 'noches'} ${when} en el ${place}, ${range}`;
};

/** HU-CRU-13: % de descuento del precio anterior respecto del programa (entero). */
export const discountPercent = (previous: string | null, program: string): number | null => {
  if (previous === null) return null;
  const before = Number(previous);
  const now = Number(program);
  if (!Number.isFinite(before) || !Number.isFinite(now) || before <= now || before <= 0) {
    return null;
  }
  return Math.round(((before - now) / before) * 100);
};

/**
 * Tarifas de la salida elegida (HU-CRU-11 · criterio 3): con tarifas por salida, las de esa salida;
 * si no, las comunes a todas.
 */
export const faresFor = (
  detail: Pick<PublicPackageDetail, 'faresByDeparture' | 'fares'>,
  departureId: string | null,
): Fare[] =>
  detail.faresByDeparture
    ? detail.fares.filter((fare) => fare.departureId === departureId)
    : detail.fares.filter((fare) => fare.departureId === null);

/** Estadías de hotel de la salida elegida (las sin salida valen para todas). */
export const staysFor = (stays: readonly HotelStay[], departureId: string | null): HotelStay[] =>
  stays.filter((stay) => stay.departureId === null || stay.departureId === departureId);

/** Penalidad de un tramo (HU-CRU-22): `$50 USD por pasajero` o `25 % del total`. */
export const penaltyLabel = (
  tier: Pick<Tier, 'penaltyType' | 'penaltyValue'>,
  formatUsd: (value: number) => string,
): string =>
  tier.penaltyType === 'PERCENT_OF_TOTAL'
    ? `${Number(tier.penaltyValue)} % del total`
    : `${formatUsd(Number(tier.penaltyValue))} por pasajero`;

/**
 * Fotos de la galería (el paquete no tiene galería propia): portada, barco, días del itinerario y
 * tarjetas de "Lo mejor del viaje", sin repetir.
 */
export const galleryImages = (detail: PublicPackageDetail, max = 8): PublicImage[] => {
  const all = [
    detail.cover,
    detail.ship.cover,
    ...detail.itineraryDays.map((day) => day.image),
    ...detail.highlights.map((card) => card.image),
  ];
  const seen = new Set<string>();
  const images: PublicImage[] = [];
  for (const image of all) {
    if (!image || seen.has(image.url)) continue;
    seen.add(image.url);
    images.push(image);
  }
  return images.slice(0, max);
};

/** Salida elegida por defecto: la primera (vienen ordenadas por fecha). */
export const defaultDeparture = (departures: readonly Departure[]): Departure | null =>
  departures[0] ?? null;
