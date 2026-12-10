import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { NewNotification, NotificationRepository } from '../domain/notification.js';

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
}
