import { Body, Controller, Get, Header, Param, Patch, Query, Req } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { buildPaginationMeta, PermissionKey } from '@atlas/shared';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator.js';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator.js';
import { actorFrom } from '../../../shared/http/actor.js';
import { toSkipTake } from '../../../shared/pagination/pagination-query.dto.js';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import { ListBookingRequestsUseCase } from '../application/list-booking-requests.use-case.js';
import { UpdateBookingRequestStatusUseCase } from '../application/update-booking-request-status.use-case.js';
import {
  BookingRequestDto,
  BookingRequestListQueryDto,
  BookingRequestListResponseDto,
  UpdateBookingRequestStatusDto,
} from './booking-request.dto.js';
import { toBookingRequestDto } from './booking-request.mapper.js';

/** D-93 · Solicitudes de pre-reserva en el panel. */
@ApiTags('admin-booking-requests')
@Controller('admin/booking-requests')
export class AdminBookingRequestsController {
  constructor(
    private readonly listRequests: ListBookingRequestsUseCase,
    private readonly updateStatus: UpdateBookingRequestStatusUseCase,
  ) {}

  @Get()
  @RequirePermission(PermissionKey.BOOKINGS_VIEW)
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: BookingRequestListResponseDto })
  async list(@Query() query: BookingRequestListQueryDto): Promise<BookingRequestListResponseDto> {
    const { items, totalItems, counts } = await this.listRequests.execute({
      status: query.status ?? null,
      search: query.search ?? null,
      ...toSkipTake(query),
    });
    return {
      data: items.map(toBookingRequestDto),
      meta: buildPaginationMeta(query.page, query.pageSize, totalItems),
      counts,
    };
  }

  @Patch(':id/status')
  @RequirePermission(PermissionKey.BOOKINGS_MANAGE)
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: BookingRequestDto })
  async changeStatus(
    @Param('id') id: string,
    @Body() dto: UpdateBookingRequestStatusDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<BookingRequestDto> {
    const updated = await this.updateStatus.execute({
      id,
      status: dto.status,
      ...actorFrom(user, request),
    });
    return toBookingRequestDto(updated);
  }
}
