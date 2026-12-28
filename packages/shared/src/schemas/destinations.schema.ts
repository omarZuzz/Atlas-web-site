import { z } from 'zod';
import { paginatedResponseSchema } from './pagination.schema.js';

/** Región de destino (HU-CRU-09). */
export const regionSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  sortOrder: z.number().int(),
  isActive: z.boolean(),
  updatedAt: z.string(),
});
export type Region = z.infer<typeof regionSchema>;
export const regionListResponseSchema = paginatedResponseSchema(regionSchema);
export type RegionListResponse = z.infer<typeof regionListResponseSchema>;

/** POST y PUT de región. Sin slug en el POST, se genera del nombre. */
export interface SaveRegionRequest {
  name: string;
  slug?: string;
}

/**
 * Evento especial (HU-CRU-09), p. ej. Cyber Day. La vigencia va en fechas de Santiago
 * (`AAAA-MM-DD`, ambos días incluidos); `isExpired` si la fecha de fin ya pasó.
 */
export const specialEventSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  startsOn: z.string().nullable(),
  endsOn: z.string().nullable(),
  isActive: z.boolean(),
  isExpired: z.boolean(),
  updatedAt: z.string(),
});
export type SpecialEvent = z.infer<typeof specialEventSchema>;
export const specialEventListResponseSchema = paginatedResponseSchema(specialEventSchema);
export type SpecialEventListResponse = z.infer<typeof specialEventListResponseSchema>;

export interface SaveSpecialEventRequest {
  name: string;
  slug?: string;
  startsOn: string | null;
  endsOn: string | null;
}
