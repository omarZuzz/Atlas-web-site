import { Module } from '@nestjs/common';
import { NotificationsService } from './application/notifications.service.js';
import { NOTIFICATION_REPOSITORY } from './domain/notification.js';
import { PrismaNotificationRepository } from './infrastructure/prisma-notification.repository.js';

/**
 * Módulo notifications. Ver README.md.
 * Exporta `NotificationsService` para que otros módulos creen avisos.
 */
@Module({
  providers: [
    NotificationsService,
    { provide: NOTIFICATION_REPOSITORY, useClass: PrismaNotificationRepository },
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
