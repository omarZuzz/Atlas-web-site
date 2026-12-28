import {
  itineraryEndsInPorts,
  type FlightSegmentType,
  type HotelStayTiming,
  type ItineraryDayType,
} from '@atlas/shared';

/** Día del itinerario (`package_itinerary_days`), en su orden. Horas `HH:MM`. */
export interface ItineraryDayRecord {
  dayType: ItineraryDayType;
  portId: string | null;
  arrivalTime: string | null;
  departureTime: string | null;
  note: string | null;
  imageMediaId: string | null;
  descriptionOverride: string | null;
}

/** Tramo Ida o Regreso del paquete (D-56). Salida `AAAA-MM-DDTHH:MM` local, sin zona. */
export interface FlightSegmentRecord {
  segmentType: FlightSegmentType;
  airlineName: string;
  departsAtLocal: string;
  arrivalTime: string | null;
}

/** Estadía de hotel escrita a mano (D-56). Fechas `AAAA-MM-DD`. */
export interface HotelStayRecord {
  departureId: string | null;
  timing: HotelStayTiming;
  hotelName: string;
  city: string | null;
  checkInDate: string;
  checkOutDate: string;
  boardBasis: string | null;
}

/** Lo que los pasos 3, 4 y 6 leen del paquete. */
export interface PackageTravelRecord {
  durationIsManual: boolean;
  itineraryDays: ItineraryDayRecord[];
  includesFlights: boolean;
  flights: FlightSegmentRecord[];
  hotelStays: HotelStayRecord[];
  transfers: string[];
  routeMapMediaId: string | null;
  routeMapMobileMediaId: string | null;
}

/** Paso 3: días en su orden y, si no es manual, la duración que resulta (criterio 3). */
export interface PackageItineraryData {
  days: ItineraryDayRecord[];
  duration: { days: number; nights: number } | null;
}

export interface PackageTravelData {
  includesFlights: boolean;
  flights: FlightSegmentRecord[];
  hotelStays: HotelStayRecord[];
  transfers: string[];
}

export interface PackageRouteData {
  routeMapMediaId: string | null;
  routeMapMobileMediaId: string | null;
}

/**
 * HU-CRU-15 · criterio 4: regla para enviar a aprobación (se usará en el módulo 07). Devuelve el
 * mensaje del rechazo, o `null` si el itinerario cumple.
 */
export const validateItineraryForSubmit = (
  days: readonly { dayType: ItineraryDayType }[],
): string | null =>
  itineraryEndsInPorts(days) ? null : 'El primer y el último día deben ser puertos.';

/**
 * HU-CRU-16 · criterio 5, simplificado por D-56 (un vuelo por paquete): con vuelo incluido debe
 * haber al menos un tramo. Devuelve el mensaje del rechazo, o `null`.
 */
export const validateFlightsForSubmit = (data: {
  includesFlights: boolean;
  flights: readonly unknown[];
}): string | null =>
  data.includesFlights && data.flights.length === 0
    ? 'El paquete incluye vuelo, pero no tiene tramos cargados.'
    : null;
