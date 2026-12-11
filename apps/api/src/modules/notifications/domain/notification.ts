/** Tipos de aviso del panel (enum `NotificationType` de la base). */
export type NotificationType =
  | 'PACKAGE_EXPIRING'
  | 'PACKAGE_EXPIRED'
  | 'PACKAGE_SUBMITTED'
  | 'PACKAGE_APPROVED'
  | 'PACKAGE_REJECTED'
  | 'FX_STALE';

export interface NewNotification {
  userId: string;
  type: NotificationType;
  packageId?: string | null;
  title: string;
  body?: string | null;
  /** Evita duplicados: si ya existe un aviso con esta clave, no se crea otro. */
  dedupeKey: string;
}

/** Un aviso de la bandeja (HU-CRU-53). */
export interface NotificationRecord {
  id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  packageId: string | null;
  readAt: Date | null;
  createdAt: Date;
}

export interface NotificationRepository {
  /** Crea el aviso si su `dedupeKey` no existe. Devuelve si lo creó. */
  createIfAbsent(notification: NewNotification): Promise<boolean>;
  /** Avisos de la persona, sin leer primero y luego del más nuevo al más antiguo. */
  listForUser(
    userId: string,
    page: { skip: number; take: number },
  ): Promise<{ items: NotificationRecord[]; totalItems: number; unreadCount: number }>;
  countUnread(userId: string): Promise<number>;
  /** Marca como leído un aviso de esa persona. `null` = no existe o es de otra persona. */
  markRead(id: string, userId: string, at: Date): Promise<NotificationRecord | null>;
}

export const NOTIFICATION_REPOSITORY = Symbol('NOTIFICATION_REPOSITORY');
