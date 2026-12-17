import type { BookingRequestRecord } from '../domain/booking-request.js';
import type { BookingRequestDto } from './booking-request.dto.js';

export const toBookingRequestDto = (record: BookingRequestRecord): BookingRequestDto => ({
  id: record.id,
  status: record.status,
  createdAt: record.createdAt.toISOString(),
  updatedAt: record.updatedAt.toISOString(),
  fullName: record.fullName,
  email: record.email,
  phone: record.phone,
  packageId: record.packageId,
  packageSlug: record.packageSlug,
  packageTitle: record.packageTitle,
  departureDate: record.departureDate,
  returnDate: record.returnDate,
  departurePort: record.departurePort,
  nights: record.nights,
  cabinName: record.cabinName,
  adults: record.adults,
  minors: record.minors,
  documents: record.documents,
  travelerType: record.travelerType,
  consentAt: record.consentAt.toISOString(),
});
