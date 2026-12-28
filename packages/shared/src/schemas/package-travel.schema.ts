import { z } from 'zod';
import {
  FLIGHT_SEGMENT_TYPES,
  HOTEL_STAY_TIMINGS,
  ITINERARY_DAY_TYPES,
  type FlightSegmentType,
  type HotelStayTiming,
  type ItineraryDayType,
} from '../policies/itinerary-rules.js';
import { mediaFileSchema } from './media.schema.js';

/** HU-CRU-15 · Día del itinerario. Horas `HH:MM`. */
export const itineraryDaySchema = z.object({
  dayType: z.enum(ITINERARY_DAY_TYPES),
  port: z.object({ id: z.string(), name: z.string(), countryCode: z.string() }).nullable(),
  arrivalTime: z.string().nullable(),
  departureTime: z.string().nullable(),
  note: z.string().nullable(),
  image: mediaFileSchema.nullable(),
  descriptionOverride: z.string().nullable(),
});
export type ItineraryDay = z.infer<typeof itineraryDaySchema>;

/** HU-CRU-16 · Tramo Ida o Regreso (D-56). Salida `AAAA-MM-DDTHH:MM` local; llegada `HH:MM`. */
export const flightSegmentSchema = z.object({
  segmentType: z.enum(FLIGHT_SEGMENT_TYPES),
  airlineName: z.string(),
  departsAtLocal: z.string(),
  arrivalTime: z.string().nullable(),
});
export type FlightSegment = z.infer<typeof flightSegmentSchema>;

/** HU-CRU-17 · Estadía de hotel escrita a mano (D-56). Fechas `AAAA-MM-DD`. */
export const hotelStaySchema = z.object({
  departureId: z.string().nullable(),
  timing: z.enum(HOTEL_STAY_TIMINGS),
  hotelName: z.string(),
  city: z.string().nullable(),
  checkInDate: z.string(),
  checkOutDate: z.string(),
  boardBasis: z.string().nullable(),
});
export type HotelStay = z.infer<typeof hotelStaySchema>;

/** Pasos 3, 4 y 6: lo que `GET /admin/packages/:id` agrega al detalle. */
export const packageTravelSchema = z.object({
  durationIsManual: z.boolean(),
  itineraryDays: z.array(itineraryDaySchema),
  includesFlights: z.boolean(),
  flights: z.array(flightSegmentSchema),
  hotelStays: z.array(hotelStaySchema),
  transfers: z.array(z.string()),
  routeMap: mediaFileSchema.nullable(),
  routeMapMobile: mediaFileSchema.nullable(),
});

/** `PUT /admin/packages/:id/itinerary` (HU-CRU-15). Reemplaza todos los días, en su orden. */
export interface SavePackageItineraryRequest {
  updatedAt: string;
  days: {
    dayType: ItineraryDayType;
    portId: string | null;
    arrivalTime: string | null;
    departureTime: string | null;
    note: string | null;
    imageMediaId: string | null;
    descriptionOverride: string | null;
  }[];
}

/** `PUT /admin/packages/:id/travel` (HU-CRU-16 y HU-CRU-17). */
export interface SavePackageTravelRequest {
  updatedAt: string;
  includesFlights: boolean;
  flights: {
    segmentType: FlightSegmentType;
    airlineName: string;
    departsAtLocal: string;
    arrivalTime: string | null;
  }[];
  hotelStays: {
    departureId: string | null;
    timing: HotelStayTiming;
    hotelName: string;
    city: string | null;
    checkInDate: string;
    checkOutDate: string;
    boardBasis: string | null;
  }[];
  transfers: string[];
}

/** `PUT /admin/packages/:id/route` (HU-CRU-18). */
export interface SavePackageRouteRequest {
  updatedAt: string;
  routeMapMediaId: string | null;
  routeMapMobileMediaId: string | null;
}
