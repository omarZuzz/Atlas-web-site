import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { BookingRequestStatus } from '@atlas/shared';
import { AuditService } from '../../audit/application/audit.service.js';
import {
  BOOKING_REQUEST_REPOSITORY,
  type BookingRequestRecord,
  type BookingRequestRepository,
} from '../domain/booking-request.js';
import { BOOKING_MESSAGES } from './booking-messages.js';

export interface UpdateBookingRequestStatusInput {
  id: string;
  status: BookingRequestStatus;
  actorId: string;
  ip: string | null;
  userAgent: string | null;
}

/** D-93 · El comercial marca la solicitud como contactada, cerrada o descartada. */
@Injectable()
export class UpdateBookingRequestStatusUseCase {
  constructor(
    @Inject(BOOKING_REQUEST_REPOSITORY) private readonly requests: BookingRequestRepository,
    private readonly audit: AuditService,
  ) {}

  async execute(input: UpdateBookingRequestStatusInput): Promise<BookingRequestRecord> {
    const current = await this.requests.findById(input.id);
    if (!current) throw new NotFoundException(BOOKING_MESSAGES.notFound);
    if (current.status === input.status) return current;
    const updated = await this.requests.updateStatus(input.id, input.status);
    await this.audit.record({
      userId: input.actorId,
      action: 'booking-request.status',
      entity: 'booking_request',
      entityId: input.id,
      before: { status: current.status },
      after: { status: updated.status },
      ip: input.ip,
      userAgent: input.userAgent,
    });
    return updated;
  }
}
