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
