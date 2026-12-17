import { z } from 'zod';
import { paginationMetaSchema } from './pagination.schema.js';

/**
 * Solicitudes de pre-reserva desde la ficha del crucero (D-93). El sitio las envía sin sesión y el
 * equipo comercial las ve en el panel. Los valores son los del enum de la base.
 */
export const BOOKING_DOCUMENTS = [
  'US_VISA',
  'PASSPORT_ONLY',
  'US_VISA_AND_PASSPORT',
  'NONE',
  'NOT_SURE',
] as const;
export type BookingDocuments = (typeof BOOKING_DOCUMENTS)[number];

export const BOOKING_TRAVELER_TYPES = ['NEW', 'FREQUENT', 'TRAVEL_AGENT'] as const;
export type BookingTravelerType = (typeof BOOKING_TRAVELER_TYPES)[number];

export const BOOKING_REQUEST_STATUSES = ['NEW', 'CONTACTED', 'CLOSED', 'DISCARDED'] as const;
export type BookingRequestStatus = (typeof BOOKING_REQUEST_STATUSES)[number];

/** Pasajeros por solicitud: de 1 a 4 adultos y de 0 a 3 menores, máximo 4 en total (una cabina). */
export const BOOKING_PASSENGERS = {
  adultsMin: 1,
  adultsMax: 4,
  minorsMax: 3,
  totalMax: 4,
} as const;

export const BOOKING_TEXT_LIMITS = { fullName: 120, email: 191, phone: 40 } as const;

/** `POST /booking-requests` (público). `website` es una trampa para bots: debe ir vacía. */
export const bookingRequestInputSchema = z.object({
  packageSlug: z.string().min(1).max(160),
  departureId: z.string().min(1).max(191),
  cabinCategoryId: z.string().min(1).max(191).nullable(),
  adults: z.number().int().min(BOOKING_PASSENGERS.adultsMin).max(BOOKING_PASSENGERS.adultsMax),
  minors: z.number().int().min(0).max(BOOKING_PASSENGERS.minorsMax),
  documents: z.enum(BOOKING_DOCUMENTS),
  travelerType: z.enum(BOOKING_TRAVELER_TYPES),
  fullName: z.string().trim().min(3).max(BOOKING_TEXT_LIMITS.fullName),
  email: z.string().trim().email().max(BOOKING_TEXT_LIMITS.email),
  phone: z.string().trim().min(7).max(BOOKING_TEXT_LIMITS.phone),
  consent: z.literal(true),
  website: z.string().max(0).optional(),
});
export type BookingRequestInput = z.infer<typeof bookingRequestInputSchema>;

/** Respuesta del envío: solo el id, sin datos de la persona. */
export const bookingRequestCreatedSchema = z.object({ id: z.string() });
export type BookingRequestCreated = z.infer<typeof bookingRequestCreatedSchema>;

/** Una solicitud en el panel, con la copia de los datos del crucero al momento de enviarla. */
export const bookingRequestSchema = z.object({
  id: z.string(),
  status: z.enum(BOOKING_REQUEST_STATUSES),
  createdAt: z.string(),
  updatedAt: z.string(),
  fullName: z.string(),
  email: z.string(),
  phone: z.string(),
  /** null si el paquete se borró definitivamente. */
  packageId: z.string().nullable(),
  packageSlug: z.string(),
  packageTitle: z.string(),
  departureDate: z.string(),
  returnDate: z.string(),
  departurePort: z.string(),
  nights: z.number().int(),
  cabinName: z.string().nullable(),
  adults: z.number().int(),
  minors: z.number().int(),
  documents: z.enum(BOOKING_DOCUMENTS),
  travelerType: z.enum(BOOKING_TRAVELER_TYPES),
  consentAt: z.string(),
});
export type BookingRequestItem = z.infer<typeof bookingRequestSchema>;

/** `GET /admin/booking-requests?status=&search=&page=&pageSize=`, con el contador por estado. */
export const bookingRequestListResponseSchema = z.object({
  data: z.array(bookingRequestSchema),
  meta: paginationMetaSchema,
  counts: z.object({
    ALL: z.number().int().min(0),
    NEW: z.number().int().min(0),
    CONTACTED: z.number().int().min(0),
    CLOSED: z.number().int().min(0),
    DISCARDED: z.number().int().min(0),
  }),
});
export type BookingRequestListResponse = z.infer<typeof bookingRequestListResponseSchema>;
