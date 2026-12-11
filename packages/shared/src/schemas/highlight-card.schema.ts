import { z } from 'zod';
import { mediaFileSchema } from './media.schema.js';

/** HU-CRU-20 · Tarjeta de "Lo mejor del viaje". `usageCount`: paquetes que la usan. */
export const highlightCardSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  isLibrary: z.boolean(),
  image: mediaFileSchema.nullable(),
  usageCount: z.number().int(),
});
export type HighlightCard = z.infer<typeof highlightCardSchema>;

export const highlightCardListResponseSchema = z.object({ data: z.array(highlightCardSchema) });
export type HighlightCardListResponse = z.infer<typeof highlightCardListResponseSchema>;

/** `POST /admin/highlight-cards` y `PUT /admin/highlight-cards/:id`. Imagen con perfil `square`. */
export interface SaveHighlightCardRequest {
  mediaId: string;
  title: string;
  description: string | null;
  isLibrary: boolean;
}
