import { Controller, Get, Header, HttpCode, Param, Post, Query, Req } from '@nestjs/common';
import { ApiOkResponse, ApiProperty, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import {
  NOTIFICATION_TYPES,
  type NotificationItem,
  type NotificationTypeName,
} from '@atlas/shared';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator.js';
import { actorFrom } from '../../../shared/http/actor.js';
import { PaginationMetaDto } from '../../../shared/catalog/catalog-response.dto.js';
import { PaginationQueryDto } from '../../../shared/pagination/pagination-query.dto.js';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import {
  CountMyUnreadNotificationsUseCase,
  ListMyNotificationsUseCase,
  MarkNotificationReadUseCase,
} from '../application/notification-inbox.use-cases.js';
import type { NotificationRecord } from '../domain/notification.js';

export class NotificationDto implements NotificationItem {
  @ApiProperty() id!: string;
  @ApiProperty({ enum: NOTIFICATION_TYPES }) type!: NotificationTypeName;
  @ApiProperty() title!: string;
  @ApiProperty({ type: String, nullable: true }) body!: string | null;
  @ApiProperty({ type: String, nullable: true }) packageId!: string | null;
  @ApiProperty({ type: String, nullable: true }) readAt!: string | null;
  @ApiProperty() createdAt!: string;
}

export class NotificationListResponseDto {
  @ApiProperty({ type: [NotificationDto] }) data!: NotificationDto[];
  @ApiProperty({ type: PaginationMetaDto }) meta!: PaginationMetaDto;
  @ApiProperty() unreadCount!: number;
}

export class NotificationUnreadCountDto {
  @ApiProperty() unreadCount!: number;
}

const toDto = (item: NotificationRecord): NotificationDto => ({
  id: item.id,
  type: item.type,
  title: item.title,
  body: item.body,
  packageId: item.packageId,
  readAt: item.readAt ? item.readAt.toISOString() : null,
  createdAt: item.createdAt.toISOString(),
});

/** HU-CRU-53 · Avisos de quien tiene la sesión (cualquier rol del panel). */
@ApiTags('admin-notifications')
@Controller('admin/notifications')
export class AdminNotificationsController {
  constructor(
    private readonly list: ListMyNotificationsUseCase,
    private readonly unread: CountMyUnreadNotificationsUseCase,
    private readonly markRead: MarkNotificationReadUseCase,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: NotificationListResponseDto })
  async inbox(
    @Query() query: PaginationQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<NotificationListResponseDto> {
    const result = await this.list.execute(user.id, query.page, query.pageSize);
    return { ...result, data: result.data.map(toDto) };
  }

  @Get('unread-count')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: NotificationUnreadCountDto })
  unreadCount(@CurrentUser() user: AuthenticatedUser): Promise<NotificationUnreadCountDto> {
    return this.unread.execute(user.id);
  }

  @Post(':id/read')
  @HttpCode(200)
  @ApiOkResponse({ type: NotificationDto })
  async read(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<NotificationDto> {
    return toDto(await this.markRead.execute(id, actorFrom(user, request)));
  }
}
