import { z } from 'zod';
import { paginationMetaSchema } from './pagination.schema.js';

/** Tipos de aviso del panel (HU-CRU-53), igual que el enum de la base. */
export const NOTIFICATION_TYPES = [
  'PACKAGE_EXPIRING',
  'PACKAGE_EXPIRED',
  'PACKAGE_SUBMITTED',
  'PACKAGE_APPROVED',
  'PACKAGE_REJECTED',
  'FX_STALE',
] as const;
export type NotificationTypeName = (typeof NOTIFICATION_TYPES)[number];

export const notificationSchema = z.object({
  id: z.string(),
  type: z.enum(NOTIFICATION_TYPES),
  title: z.string(),
  body: z.string().nullable(),
  packageId: z.string().nullable(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});
export type NotificationItem = z.infer<typeof notificationSchema>;

/** `GET /admin/notifications`: bandeja paginada con el total sin leer (la campana). */
export const notificationListResponseSchema = z.object({
  data: z.array(notificationSchema),
  meta: paginationMetaSchema,
  unreadCount: z.number().int().min(0),
});
export type NotificationListResponse = z.infer<typeof notificationListResponseSchema>;

/** `GET /admin/notifications/unread-count`. */
export const notificationUnreadCountSchema = z.object({ unreadCount: z.number().int().min(0) });
