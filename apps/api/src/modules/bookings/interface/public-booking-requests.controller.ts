import { Body, Controller, Header, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { ApiCreatedResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { Public } from '../../../shared/decorators/public.decorator.js';
import { SensitiveRateLimit } from '../../../shared/decorators/sensitive-rate-limit.decorator.js';
import { requestContext } from '../../../shared/http/request-context.js';
import { CreateBookingRequestUseCase } from '../application/create-booking-request.use-case.js';
import { BookingRequestCreatedDto, CreateBookingRequestDto } from './booking-request.dto.js';

/** D-93 · Pre-reserva desde la ficha del crucero: sin sesión y con límite estricto por IP. */
@ApiTags('booking-requests')
@Public()
@Controller('booking-requests')
export class PublicBookingRequestsController {
  constructor(private readonly createRequest: CreateBookingRequestUseCase) {}

  @Post()
  @SensitiveRateLimit()
  @HttpCode(HttpStatus.CREATED)
  @Header('Cache-Control', 'no-store')
  @ApiCreatedResponse({ type: BookingRequestCreatedDto })
  create(
    @Body() dto: CreateBookingRequestDto,
    @Req() request: Request,
  ): Promise<BookingRequestCreatedDto> {
    return this.createRequest.execute({
      ...dto,
      cabinCategoryId: dto.cabinCategoryId ?? null,
      ...requestContext(request),
    });
  }
}
