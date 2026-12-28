import { Inject, Injectable } from '@nestjs/common';
import {
  BOOKING_REQUEST_REPOSITORY,
  type BookingRequestListQuery,
  type BookingRequestRepository,
} from '../domain/booking-request.js';

/** D-93 · Solicitudes de pre-reserva en el panel, más recientes primero. */
@Injectable()
export class ListBookingRequestsUseCase {
  constructor(
    @Inject(BOOKING_REQUEST_REPOSITORY) private readonly requests: BookingRequestRepository,
  ) {}

  execute(query: BookingRequestListQuery) {
    return this.requests.list({ ...query, search: query.search?.trim() || null });
  }
}
