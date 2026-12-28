import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module.js';
import { PackagesModule } from '../packages/packages.module.js';
import { CreateBookingRequestUseCase } from './application/create-booking-request.use-case.js';
import { ListBookingRequestsUseCase } from './application/list-booking-requests.use-case.js';
import { UpdateBookingRequestStatusUseCase } from './application/update-booking-request-status.use-case.js';
import { BOOKING_REQUEST_REPOSITORY } from './domain/booking-request.js';
import { PrismaBookingRequestRepository } from './infrastructure/prisma-booking-request.repository.js';
import { AdminBookingRequestsController } from './interface/admin-booking-requests.controller.js';
import { PublicBookingRequestsController } from './interface/public-booking-requests.controller.js';

/**
 * Módulo bookings. Ver README.md.
 * D-93: solicitudes de pre-reserva desde la ficha del crucero.
 */
@Module({
  imports: [AuditModule, PackagesModule],
  controllers: [PublicBookingRequestsController, AdminBookingRequestsController],
  providers: [
    CreateBookingRequestUseCase,
    ListBookingRequestsUseCase,
    UpdateBookingRequestStatusUseCase,
    { provide: BOOKING_REQUEST_REPOSITORY, useClass: PrismaBookingRequestRepository },
  ],
  exports: [],
})
export class BookingsModule {}
