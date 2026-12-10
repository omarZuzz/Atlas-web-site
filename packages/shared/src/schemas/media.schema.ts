import { z } from 'zod';
import { MEDIA_MIME_TYPES } from '../policies/media-profiles.js';
import { paginatedResponseSchema } from './pagination.schema.js';

/** Un archivo de la biblioteca (HU-CRU-50) tal como lo devuelve la API. */
export const mediaFileSchema = z.object({
  id: z.string(),
  /** URL pública del archivo. Puede ser relativa a la API (`/api/v1/media/files/...`). */
  url: z.string(),
  originalName: z.string().nullable(),
  mimeType: z.enum(MEDIA_MIME_TYPES),
  sizeBytes: z.number().int().min(0),
  width: z.number().int().nullable(),
  height: z.number().int().nullable(),
  altText: z.string().nullable(),
  createdAt: z.string(),
});

export type MediaFile = z.infer<typeof mediaFileSchema>;

/** GET /admin/media?search=&page=&pageSize= */
export const mediaListResponseSchema = paginatedResponseSchema(mediaFileSchema);

export type MediaListResponse = z.infer<typeof mediaListResponseSchema>;
