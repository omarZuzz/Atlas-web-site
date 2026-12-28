import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module.js';
import {
  CountMyUnreadNotificationsUseCase,
  ListMyNotificationsUseCase,
  MarkNotificationReadUseCase,
} from './application/notification-inbox.use-cases.js';
import { NotificationsService } from './application/notifications.service.js';
import { AdminNotificationsController } from './interface/admin-notifications.controller.js';
import { NOTIFICATION_REPOSITORY } from './domain/notification.js';
import { PrismaNotificationRepository } from './infrastructure/prisma-notification.repository.js';

/**
 * Módulo notifications. Ver README.md.
 * Exporta `NotificationsService` para que otros módulos creen avisos.
 */
@Module({
  imports: [AuditModule],
  controllers: [AdminNotificationsController],
  providers: [
    NotificationsService,
    ListMyNotificationsUseCase,
    CountMyUnreadNotificationsUseCase,
    MarkNotificationReadUseCase,
    { provide: NOTIFICATION_REPOSITORY, useClass: PrismaNotificationRepository },
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
