import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type {
  NewNotification,
  NotificationRecord,
  NotificationRepository,
  NotificationType,
} from '../domain/notification.js';

const select = {
  id: true,
  type: true,
  title: true,
  body: true,
  packageId: true,
  readAt: true,
  createdAt: true,
} as const;

const toRecord = (row: {
  id: string;
  type: string;
  title: string;
  body: string | null;
  packageId: string | null;
  readAt: Date | null;
  createdAt: Date;
}): NotificationRecord => ({ ...row, type: row.type as NotificationType });

const UNIQUE_VIOLATION = 'P2002';

@Injectable()
export class PrismaNotificationRepository implements NotificationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createIfAbsent(notification: NewNotification): Promise<boolean> {
    try {
      await this.prisma.notification.create({
        data: {
          userId: notification.userId,
          type: notification.type,
          packageId: notification.packageId ?? null,
          title: notification.title,
          body: notification.body ?? null,
          dedupeKey: notification.dedupeKey,
        },
      });
      return true;
    } catch (error) {
      // La clave única `dedupe_key` resuelve la carrera entre dos ejecuciones simultáneas.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_VIOLATION
      ) {
        return false;
      }
      throw error;
    }
  }

  async listForUser(
    userId: string,
    page: { skip: number; take: number },
  ): Promise<{ items: NotificationRecord[]; totalItems: number; unreadCount: number }> {
    const [rows, totalItems, unreadCount] = await this.prisma.$transaction([
      this.prisma.notification.findMany({
        where: { userId },
        // MySQL y MariaDB ordenan NULL primero en ASC: los sin leer quedan arriba.
        orderBy: [{ readAt: 'asc' }, { createdAt: 'desc' }, { id: 'desc' }],
        skip: page.skip,
        take: page.take,
        select,
      }),
      this.prisma.notification.count({ where: { userId } }),
      this.prisma.notification.count({ where: { userId, readAt: null } }),
    ]);
    return { items: rows.map(toRecord), totalItems, unreadCount };
  }

  countUnread(userId: string): Promise<number> {
    return this.prisma.notification.count({ where: { userId, readAt: null } });
  }

  async markRead(id: string, userId: string, at: Date): Promise<NotificationRecord | null> {
    await this.prisma.notification.updateMany({
      where: { id, userId, readAt: null },
      data: { readAt: at },
    });
    const row = await this.prisma.notification.findFirst({ where: { id, userId }, select });
    return row ? toRecord(row) : null;
  }
}
