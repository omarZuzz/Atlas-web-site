import { z } from 'zod';
import { PACKAGE_PUBLISH_ISSUE_CODES } from '../policies/package-publish-rules.js';

/** Un faltante para publicar, con el paso del formulario donde se corrige. */
export const packagePublishIssueSchema = z.object({
  code: z.enum(PACKAGE_PUBLISH_ISSUE_CODES as [string, ...string[]]),
  step: z.number().int().min(1).max(8),
  message: z.string(),
});
export type PackagePublishIssue = z.infer<typeof packagePublishIssueSchema>;

/** `GET /admin/packages/:id/publish-check`: la lista completa de faltantes (vacía = se puede). */
export const packagePublishCheckSchema = z.object({
  ready: z.boolean(),
  issues: z.array(packagePublishIssueSchema),
  /** Publicación programada futura (UTC): "Publicar" no se usa; lo publica la tarea (módulo 08). */
  scheduledFor: z.string().nullable(),
  /** HU-CRU-30 · criterio 2: fecha límite sugerida (Santiago `AAAA-MM-DDTHH:mm`), si hay salidas. */
  suggestedDeadline: z.string().nullable(),
  /** HU-CRU-30 · criterio 1: la más tardía permitida, el día de la última salida (Santiago). */
  latestDeadline: z.string().nullable(),
});
export type PackagePublishCheck = z.infer<typeof packagePublishCheckSchema>;

/** `PUT /admin/packages/:id/schedule` (paso 8): fechas y horas de Santiago `AAAA-MM-DDTHH:mm`. */
export interface SavePackageScheduleRequest {
  updatedAt: string;
  saleDeadlineAt: string | null;
  publishFrom: string | null;
}

/** `POST /admin/packages/:id/publish` y `.../unpublish`. */
export interface PackageStatusRequest {
  updatedAt: string;
  /** Obligatorio al despublicar (HU-CRU-27). */
  reason?: string;
}

/** `POST /admin/packages/:id/trash` (HU-CRU-28 · criterio 1): se confirma escribiendo el título. */
export interface PackageTrashRequest {
  updatedAt: string;
  confirmTitle: string;
}

/** `POST /admin/packages/trash/empty` y tarea `purge-trash` (HU-CRU-28 y HU-CRU-35). */
export const packagePurgeResultSchema = z.object({
  purged: z.number().int().min(0),
  /** Con reservas o cotizaciones: no se borran (hoy siempre 0, D-69). */
  blocked: z.number().int().min(0),
});
export type PackagePurgeResult = z.infer<typeof packagePurgeResultSchema>;

/** Un campo que cambió en un registro del historial (HU-CRU-52 · criterio 2). */
export const packageHistoryChangeSchema = z.object({
  path: z.string(),
  before: z.unknown(),
  after: z.unknown(),
});

/** Un registro del historial del paquete: `actorName` null = "Sistema". */
export const packageHistoryItemSchema = z.object({
  id: z.string(),
  at: z.string(),
  actorName: z.string().nullable(),
  action: z.string(),
  reason: z.string().nullable(),
  changes: z.array(packageHistoryChangeSchema),
});
export type PackageHistoryItem = z.infer<typeof packageHistoryItemSchema>;
