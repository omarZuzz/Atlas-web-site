import { Inject, Injectable, UnprocessableEntityException } from '@nestjs/common';
import { BOOKING_PASSENGERS, type BookingDocuments, type BookingTravelerType } from '@atlas/shared';
import { AuditService } from '../../audit/application/audit.service.js';
import { PackageBookingLookupService } from '../../packages/application/package-booking-lookup.service.js';
import {
  BOOKING_REQUEST_REPOSITORY,
  type BookingRequestRepository,
} from '../domain/booking-request.js';
import { BOOKING_MESSAGES } from './booking-messages.js';

export interface CreateBookingRequestInput {
  packageSlug: string;
  departureId: string;
  cabinCategoryId: string | null;
  adults: number;
  minors: number;
  documents: BookingDocuments;
  travelerType: BookingTravelerType;
  fullName: string;
  email: string;
  phone: string;
  /** Trampa para bots: si viene con texto, se responde como si nada y no se guarda. */
  website?: string;
  ip: string | null;
  userAgent: string | null;
}

/**
 * D-93 · Pre-reserva desde la ficha del crucero. La salida debe seguir a la venta y la cabina
 * tener tarifa en ella (si la salida no tiene cabinas con tarifa, la cabina queda por confirmar).
 */
@Injectable()
export class CreateBookingRequestUseCase {
  constructor(
    @Inject(BOOKING_REQUEST_REPOSITORY) private readonly requests: BookingRequestRepository,
    private readonly packages: PackageBookingLookupService,
    private readonly audit: AuditService,
  ) {}

  async execute(input: CreateBookingRequestInput, now: Date = new Date()): Promise<{ id: string }> {
    if (input.website) return { id: 'ok' };
    if (input.adults + input.minors > BOOKING_PASSENGERS.totalMax) {
      throw new UnprocessableEntityException(
        BOOKING_MESSAGES.tooManyPassengers(BOOKING_PASSENGERS.totalMax),
      );
    }
    const departure = await this.packages.findBookable(input.packageSlug, input.departureId, now);
    if (!departure) throw new UnprocessableEntityException(BOOKING_MESSAGES.departureUnavailable);

    let cabin: { id: string; name: string } | null = null;
    if (departure.cabins.length > 0) {
      if (!input.cabinCategoryId) {
        throw new UnprocessableEntityException(BOOKING_MESSAGES.cabinRequired);
      }
      cabin = departure.cabins.find((item) => item.id === input.cabinCategoryId) ?? null;
      if (!cabin) throw new UnprocessableEntityException(BOOKING_MESSAGES.cabinUnavailable);
    }

    const created = await this.requests.create({
      packageId: departure.packageId,
      packageSlug: departure.packageSlug,
      packageTitle: departure.packageTitle,
      departureId: departure.departureId,
      departureDate: departure.departureDate,
      returnDate: departure.returnDate,
      departurePort: departure.departurePort,
      nights: departure.nights,
      cabinCategoryId: cabin?.id ?? null,
      cabinName: cabin?.name ?? null,
      adults: input.adults,
      minors: input.minors,
      documents: input.documents,
      travelerType: input.travelerType,
      fullName: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      consentAt: now,
      ip: input.ip,
      userAgent: input.userAgent?.slice(0, 255) ?? null,
    });

    // Sin datos de la persona en la bitácora: quedan solo en la solicitud.
    await this.audit.record({
      userId: null,
      action: 'booking-request.create',
      entity: 'booking_request',
      entityId: created.id,
      after: {
        packageSlug: created.packageSlug,
        departureDate: created.departureDate,
        cabinName: created.cabinName,
        adults: created.adults,
        minors: created.minors,
      },
      ip: input.ip,
      userAgent: input.userAgent,
    });
    return { id: created.id };
  }
}
