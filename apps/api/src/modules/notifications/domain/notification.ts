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

export interface NotificationRepository {
  /** Crea el aviso si su `dedupeKey` no existe. Devuelve si lo creó. */
  createIfAbsent(notification: NewNotification): Promise<boolean>;
}

export const NOTIFICATION_REPOSITORY = Symbol('NOTIFICATION_REPOSITORY');
