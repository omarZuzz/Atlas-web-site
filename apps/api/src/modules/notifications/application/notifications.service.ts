import { Inject, Injectable } from '@nestjs/common';
import {
  NOTIFICATION_REPOSITORY,
  type NewNotification,
  type NotificationRepository,
} from '../domain/notification.js';

/**
 * Servicio público del módulo notifications: única vía para crear avisos del panel.
 * La lectura y la campana del panel llegan con HU-CRU-53 (módulo 07).
 */
@Injectable()
export class NotificationsService {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY) private readonly repository: NotificationRepository,
  ) {}

  /** Crea el aviso una sola vez por `dedupeKey` (p. ej. `<userId>:FX_STALE:<aaaa-mm-dd>`). */
  notifyOnce(notification: NewNotification): Promise<boolean> {
    return this.repository.createIfAbsent(notification);
  }
}
