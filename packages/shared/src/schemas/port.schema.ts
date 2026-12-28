import { z } from 'zod';
import { mediaFileSchema } from './media.schema.js';
import { paginatedResponseSchema } from './pagination.schema.js';

/** Puerto (HU-CRU-04). La primera imagen es la principal del carrusel. */
export const portSchema = z.object({
  id: z.string(),
  name: z.string(),
  countryCode: z.string().length(2),
  shortDescription: z.string().nullable(),
  mapUrl: z.string().nullable(),
  images: z.array(mediaFileSchema),
  isActive: z.boolean(),
  updatedAt: z.string(),
});
export type Port = z.infer<typeof portSchema>;
export const portListResponseSchema = paginatedResponseSchema(portSchema);
export type PortListResponse = z.infer<typeof portListResponseSchema>;

/** Sugerencia del buscador (`PortPicker`): solo activos. */
export const portOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  countryCode: z.string().length(2),
});
export type PortOption = z.infer<typeof portOptionSchema>;
export const portOptionsResponseSchema = z.object({ data: z.array(portOptionSchema) });
export type PortOptionsResponse = z.infer<typeof portOptionsResponseSchema>;

export interface SavePortRequest {
  name: string;
  countryCode: string;
  shortDescription: string | null;
  mapUrl: string | null;
  /** En el orden del carrusel. */
  mediaIds: string[];
}
