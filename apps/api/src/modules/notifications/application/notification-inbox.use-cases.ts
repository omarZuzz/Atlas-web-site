import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { buildPaginationMeta } from '@atlas/shared';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import {
  NOTIFICATION_REPOSITORY,
  type NotificationRecord,
  type NotificationRepository,
} from '../domain/notification.js';

export const NOTIFICATION_MESSAGES = {
  notFound: 'El aviso no existe.',
} as const;

/** HU-CRU-53 · Bandeja de quien tiene la sesión, con el total sin leer. */
@Injectable()
export class ListMyNotificationsUseCase {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY) private readonly repository: NotificationRepository,
  ) {}

  async execute(userId: string, page: number, pageSize: number) {
    const result = await this.repository.listForUser(userId, {
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    return {
      data: result.items,
      meta: buildPaginationMeta(page, pageSize, result.totalItems),
      unreadCount: result.unreadCount,
    };
  }
}

/** HU-CRU-53 · criterio 1: el número de la campana. */
@Injectable()
export class CountMyUnreadNotificationsUseCase {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY) private readonly repository: NotificationRepository,
  ) {}

  async execute(userId: string): Promise<{ unreadCount: number }> {
    return { unreadCount: await this.repository.countUnread(userId) };
  }
}

/** HU-CRU-53 · criterio 2: al abrir un aviso queda leído (`read_at`). Solo los propios. */
@Injectable()
export class MarkNotificationReadUseCase {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY) private readonly repository: NotificationRepository,
    private readonly audit: AuditService,
  ) {}

  async execute(
    id: string,
    actor: ActorContext,
    now: Date = new Date(),
  ): Promise<NotificationRecord> {
    const read = await this.repository.markRead(id, actor.actorId, now);
    if (!read) throw new NotFoundException(NOTIFICATION_MESSAGES.notFound);
    if (read.readAt?.getTime() === now.getTime()) {
      await this.audit.record({
        userId: actor.actorId,
        action: 'notification.read',
        entity: 'notifications',
        entityId: id,
        before: { readAt: null },
        after: { readAt: now },
        ip: actor.ip,
        userAgent: actor.userAgent,
      });
    }
    return read;
  }
}
