import {
  AIRLINE_NAME_MAX,
  HOTEL_BOARD_BASIS_MAX,
  HOTEL_CITY_MAX,
  HOTEL_NAME_MAX,
  HOTEL_STAYS_MAX,
  ITINERARY_DAYS_MAX,
  ITINERARY_DESCRIPTION_MAX,
  ITINERARY_NOTE_MAX,
  TIME_PATTERN,
  TRANSFER_ROUTE_MAX,
  TRANSFERS_MAX,
  daysInRange,
  isBusinessDate,
  preCruiseMismatch,
  type FlightSegmentType,
  type HotelStayTiming,
  type ItineraryDayType,
  type MediaFile,
  type PackageDetail,
  type PortOption,
  type SavePackageItineraryRequest,
  type SavePackageRouteRequest,
  type SavePackageTravelRequest,
} from '@atlas/shared';

let seq = 0;
const newKey = () => `row-${++seq}`;
const orNull = (text: string): string | null => text.trim() || null;

// ─── Paso 3 · Itinerario (HU-CRU-15) ───

export interface ItineraryRow {
  key: string;
  dayType: ItineraryDayType;
  port: PortOption | null;
  arrivalTime: string;
  departureTime: string;
  note: string;
  image: MediaFile | null;
  descriptionOverride: string;
}

export type ItineraryIssue =
  'port' | 'time' | 'firstArrival' | 'lastDeparture' | 'order' | 'note' | 'description';
export interface ItineraryErrors {
  tooMany: boolean;
  rows: Record<string, ItineraryIssue[]>;
}

export const toItineraryRows = (detail: PackageDetail): ItineraryRow[] =>
  detail.itineraryDays.map((day) => ({
    key: newKey(),
    dayType: day.dayType,
    port: day.port,
    arrivalTime: day.arrivalTime ?? '',
    departureTime: day.departureTime ?? '',
    note: day.note ?? '',
    image: day.image,
    descriptionOverride: day.descriptionOverride ?? '',
  }));

const emptyDay = (dayType: ItineraryDayType, port: PortOption | null = null): ItineraryRow => ({
  key: newKey(),
  dayType,
  port,
  arrivalTime: '',
  departureTime: '',
  note: '',
  image: null,
  descriptionOverride: '',
});

/** Cambia el tipo del día; la navegación no lleva puerto, horas ni foto (CHECK de la base). */
export const withDayType = (row: ItineraryRow, dayType: ItineraryDayType): ItineraryRow =>
  dayType === 'AT_SEA'
    ? { ...row, dayType, port: null, arrivalTime: '', departureTime: '', image: null }
    : { ...row, dayType };

/**
 * D-57: genera un día por fecha del rango (ambas incluidas). Conserva los días que ya existen, en
 * su orden; los nuevos son de navegación, salvo el primero, que parte en el puerto de salida.
 * `removed` cuenta los días que sobran si el rango se acorta (el panel pide confirmación).
 */
export const generateItinerary = (
  rows: readonly ItineraryRow[],
  start: string,
  end: string,
  departurePort: PortOption | null,
): { rows: ItineraryRow[]; removed: number } | null => {
  const total = daysInRange(start, end);
  if (total === null || total > ITINERARY_DAYS_MAX) return null;
  const kept = rows.slice(0, total);
  const added = Array.from({ length: total - kept.length }, (_, index) =>
    kept.length + index === 0 ? emptyDay('PORT', departurePort) : emptyDay('AT_SEA'),
  );
  return { rows: [...kept, ...added], removed: Math.max(0, rows.length - total) };
};

/** Agrega un día al final: de navegación, o el puerto de salida si es el primero. */
export const appendDay = (
  rows: readonly ItineraryRow[],
  departurePort: PortOption | null,
): ItineraryRow[] => [
  ...rows,
  rows.length === 0 ? emptyDay('PORT', departurePort) : emptyDay('AT_SEA'),
];

/** Las mismas reglas que el caso de uso de la API (y los CHECK de la base). */
export const validateItinerary = (rows: readonly ItineraryRow[]): ItineraryErrors => {
  const errors: ItineraryErrors = { tooMany: rows.length > ITINERARY_DAYS_MAX, rows: {} };
  rows.forEach((row, index) => {
    const issues: ItineraryIssue[] = [];
    const arrival = row.arrivalTime.trim();
    const departure = row.departureTime.trim();
    if (row.dayType === 'PORT') {
      if (!row.port) issues.push('port');
      if ((arrival && !TIME_PATTERN.test(arrival)) || (departure && !TIME_PATTERN.test(departure)))
        issues.push('time');
      else if (arrival && departure && departure <= arrival) issues.push('order');
      if (index === 0 && arrival) issues.push('firstArrival');
      if (index === rows.length - 1 && rows.length > 1 && departure) issues.push('lastDeparture');
    }
    if (row.note.trim().length > ITINERARY_NOTE_MAX) issues.push('note');
    if (row.descriptionOverride.trim().length > ITINERARY_DESCRIPTION_MAX)
      issues.push('description');
    if (issues.length > 0) errors.rows[row.key] = issues;
  });
  return errors;
};

export const hasItineraryErrors = (errors: ItineraryErrors): boolean =>
  errors.tooMany || Object.keys(errors.rows).length > 0;

export const toItineraryRequest = (
  rows: readonly ItineraryRow[],
  updatedAt: string,
): SavePackageItineraryRequest => ({
  updatedAt,
  days: rows.map((row) => {
    const port = row.dayType === 'PORT';
    return {
      dayType: row.dayType,
      portId: port ? (row.port?.id ?? null) : null,
      arrivalTime: port ? orNull(row.arrivalTime) : null,
      departureTime: port ? orNull(row.departureTime) : null,
      note: orNull(row.note),
      imageMediaId: port ? (row.image?.id ?? null) : null,
      descriptionOverride: orNull(row.descriptionOverride),
    };
  }),
});

export const sameItinerary = (a: readonly ItineraryRow[], b: readonly ItineraryRow[]): boolean =>
  JSON.stringify(toItineraryRequest(a, '').days) === JSON.stringify(toItineraryRequest(b, '').days);

// ─── Paso 4 · Vuelos, hotel y traslados (HU-CRU-16 y HU-CRU-17, D-56) ───

export interface FlightDraft {
  airlineName: string;
  date: string;
  time: string;
  arrivalTime: string;
}

export interface HotelRow {
  key: string;
  /** `''` = todas las salidas. */
  departureId: string;
  timing: HotelStayTiming;
  hotelName: string;
  city: string;
  checkInDate: string;
  checkOutDate: string;
  boardBasis: string;
}

export interface TravelDraft {
  includesFlights: boolean;
  flights: Record<FlightSegmentType, FlightDraft>;
  hotels: HotelRow[];
  transfers: string[];
}

export type FlightIssue = 'airline' | 'date' | 'time' | 'arrival';
export type HotelIssue = 'name' | 'city' | 'dates' | 'order' | 'board';
export interface TravelErrors {
  flights: Partial<Record<FlightSegmentType, FlightIssue[]>>;
  hotels: Record<string, HotelIssue[]>;
  tooManyHotels: boolean;
  transfers: boolean;
}

const emptyFlight = (): FlightDraft => ({ airlineName: '', date: '', time: '', arrivalTime: '' });

export const emptyHotel = (): HotelRow => ({
  key: newKey(),
  departureId: '',
  timing: 'PRE_CRUISE',
  hotelName: '',
  city: '',
  checkInDate: '',
  checkOutDate: '',
  boardBasis: '',
});

export const toTravelDraft = (detail: PackageDetail): TravelDraft => {
  const flights: Record<FlightSegmentType, FlightDraft> = {
    OUTBOUND: emptyFlight(),
    RETURN: emptyFlight(),
  };
  for (const segment of detail.flights) {
    const [date = '', time = ''] = segment.departsAtLocal.split('T');
    flights[segment.segmentType] = {
      airlineName: segment.airlineName,
      date,
      time,
      arrivalTime: segment.arrivalTime ?? '',
    };
  }
  return {
    includesFlights: detail.includesFlights,
    flights,
    hotels: detail.hotelStays.map((stay) => ({
      key: newKey(),
      departureId: stay.departureId ?? '',
      timing: stay.timing,
      hotelName: stay.hotelName,
      city: stay.city ?? '',
      checkInDate: stay.checkInDate,
      checkOutDate: stay.checkOutDate,
      boardBasis: stay.boardBasis ?? '',
    })),
    transfers: [...detail.transfers],
  };
};

const flightIsEmpty = (flight: FlightDraft) =>
  !flight.airlineName.trim() && !flight.date && !flight.time.trim() && !flight.arrivalTime.trim();

/** Validación de forma (sin reglas de horarios, D-56): solo que los datos estén completos. */
export const validateTravel = (draft: TravelDraft): TravelErrors => {
  const errors: TravelErrors = {
    flights: {},
    hotels: {},
    tooManyHotels: draft.hotels.length > HOTEL_STAYS_MAX,
    transfers:
      draft.transfers.filter((route) => route.trim()).length > TRANSFERS_MAX ||
      draft.transfers.some((route) => route.trim().length > TRANSFER_ROUTE_MAX),
  };
  if (draft.includesFlights) {
    for (const type of ['OUTBOUND', 'RETURN'] as const) {
      const flight = draft.flights[type];
      if (flightIsEmpty(flight)) continue;
      const issues: FlightIssue[] = [];
      const airline = flight.airlineName.trim();
      if (!airline || airline.length > AIRLINE_NAME_MAX) issues.push('airline');
      if (!isBusinessDate(flight.date)) issues.push('date');
      if (!TIME_PATTERN.test(flight.time.trim())) issues.push('time');
      if (flight.arrivalTime.trim() && !TIME_PATTERN.test(flight.arrivalTime.trim()))
        issues.push('arrival');
      if (issues.length > 0) errors.flights[type] = issues;
    }
  }
  for (const hotel of draft.hotels) {
    const issues: HotelIssue[] = [];
    const name = hotel.hotelName.trim();
    if (!name || name.length > HOTEL_NAME_MAX) issues.push('name');
    if (hotel.city.trim().length > HOTEL_CITY_MAX) issues.push('city');
    if (!isBusinessDate(hotel.checkInDate) || !isBusinessDate(hotel.checkOutDate))
      issues.push('dates');
    else if (hotel.checkOutDate <= hotel.checkInDate) issues.push('order');
    if (hotel.boardBasis.trim().length > HOTEL_BOARD_BASIS_MAX) issues.push('board');
    if (issues.length > 0) errors.hotels[hotel.key] = issues;
  }
  return errors;
};

export const hasTravelErrors = (errors: TravelErrors): boolean =>
  Object.keys(errors.flights).length > 0 ||
  Object.keys(errors.hotels).length > 0 ||
  errors.tooManyHotels ||
  errors.transfers;

export const toTravelRequest = (
  draft: TravelDraft,
  updatedAt: string,
): SavePackageTravelRequest => ({
  updatedAt,
  includesFlights: draft.includesFlights,
  flights: draft.includesFlights
    ? (['OUTBOUND', 'RETURN'] as const)
        .filter((type) => !flightIsEmpty(draft.flights[type]))
        .map((type) => {
          const flight = draft.flights[type];
          return {
            segmentType: type,
            airlineName: flight.airlineName.trim(),
            departsAtLocal: `${flight.date}T${flight.time.trim()}`,
            arrivalTime: orNull(flight.arrivalTime),
          };
        })
    : [],
  hotelStays: draft.hotels.map((hotel) => ({
    departureId: hotel.departureId || null,
    timing: hotel.timing,
    hotelName: hotel.hotelName.trim(),
    city: orNull(hotel.city),
    checkInDate: hotel.checkInDate,
    checkOutDate: hotel.checkOutDate,
    boardBasis: orNull(hotel.boardBasis),
  })),
  transfers: draft.transfers.map((route) => route.trim()).filter(Boolean),
});

export const sameTravel = (a: TravelDraft, b: TravelDraft): boolean =>
  JSON.stringify(toTravelRequest(a, '')) === JSON.stringify(toTravelRequest(b, ''));

/**
 * HU-CRU-17 · criterio 2: hoteles pre crucero cuya salida no coincide con el zarpe. Si el hotel
 * es para todas las salidas, se compara con cada una.
 */
export const preCruiseWarnings = (
  draft: TravelDraft,
  departures: PackageDetail['departures'],
): string[] =>
  draft.hotels
    .filter((hotel) => hotel.timing === 'PRE_CRUISE' && isBusinessDate(hotel.checkOutDate))
    .filter((hotel) =>
      departures
        .filter((row) => !hotel.departureId || row.id === hotel.departureId)
        .some((row) => preCruiseMismatch(hotel.checkOutDate, row.departureDate)),
    )
    .map((hotel) => hotel.key);

// ─── Paso 6 · Ruta (HU-CRU-18) ───

export interface RouteDraft {
  map: MediaFile | null;
  mobile: MediaFile | null;
}

export const toRouteDraft = (detail: PackageDetail): RouteDraft => ({
  map: detail.routeMap,
  mobile: detail.routeMapMobile,
});

export const toRouteRequest = (draft: RouteDraft, updatedAt: string): SavePackageRouteRequest => ({
  updatedAt,
  routeMapMediaId: draft.map?.id ?? null,
  routeMapMobileMediaId: draft.mobile?.id ?? null,
});
