import type { BookingDocuments, BookingRequestStatus, BookingTravelerType } from '@atlas/shared';

/** D-93 · Solicitud de pre-reserva, con la copia de los datos del crucero al enviarla. */
export interface BookingRequestRecord {
  id: string;
  status: BookingRequestStatus;
  packageId: string | null;
  packageSlug: string;
  packageTitle: string;
  departureId: string;
  /** `AAAA-MM-DD`. */
  departureDate: string;
  returnDate: string;
  departurePort: string;
  nights: number;
  cabinCategoryId: string | null;
  cabinName: string | null;
  adults: number;
  minors: number;
  documents: BookingDocuments;
  travelerType: BookingTravelerType;
  fullName: string;
  email: string;
  phone: string;
  consentAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type NewBookingRequest = Omit<
  BookingRequestRecord,
  'id' | 'status' | 'createdAt' | 'updatedAt'
> & { ip: string | null; userAgent: string | null };

export interface BookingRequestListQuery {
  status: BookingRequestStatus | null;
  /** Nombre o correo, sin distinguir mayúsculas. */
  search: string | null;
  skip: number;
  take: number;
}

export type BookingRequestCounts = Record<BookingRequestStatus | 'ALL', number>;

export interface BookingRequestRepository {
  create(request: NewBookingRequest): Promise<BookingRequestRecord>;
  findById(id: string): Promise<BookingRequestRecord | null>;
  /** Más recientes primero, con el contador por estado (con la misma búsqueda). */
  list(query: BookingRequestListQuery): Promise<{
    items: BookingRequestRecord[];
    totalItems: number;
    counts: BookingRequestCounts;
  }>;
  updateStatus(id: string, status: BookingRequestStatus): Promise<BookingRequestRecord>;
}

export const BOOKING_REQUEST_REPOSITORY = Symbol('BOOKING_REQUEST_REPOSITORY');
