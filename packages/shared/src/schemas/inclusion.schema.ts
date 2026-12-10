import { z } from 'zod';
import {
  INCLUSION_ICONS,
  INCLUSION_KINDS,
  INCLUSION_SUGGESTED_TYPES,
  type InclusionKind,
  type InclusionSuggestedType,
} from '../policies/inclusion-rules.js';
import { paginatedResponseSchema } from './pagination.schema.js';

/** Ítem de la lista maestra (HU-CRU-07). */
export const inclusionItemSchema = z.object({
  id: z.string(),
  label: z.string(),
  icon: z.enum(INCLUSION_ICONS).nullable(),
  suggestedType: z.enum(INCLUSION_SUGGESTED_TYPES),
  isActive: z.boolean(),
  updatedAt: z.string(),
});
export type InclusionItem = z.infer<typeof inclusionItemSchema>;
export const inclusionItemListResponseSchema = paginatedResponseSchema(inclusionItemSchema);
export type InclusionItemListResponse = z.infer<typeof inclusionItemListResponseSchema>;
export const inclusionItemOptionsResponseSchema = z.object({ data: z.array(inclusionItemSchema) });
export type InclusionItemOptionsResponse = z.infer<typeof inclusionItemOptionsResponseSchema>;

export interface SaveInclusionItemRequest {
  label: string;
  icon: string | null;
  suggestedType: InclusionSuggestedType;
}

/** Criterios 1 y 2: crear desde el paquete; si el texto ya existe, devuelve el existente. */
export const quickInclusionItemResponseSchema = z.object({
  item: inclusionItemSchema,
  created: z.boolean(),
});
export type QuickInclusionItemResponse = z.infer<typeof quickInclusionItemResponseSchema>;

/** Ítems habituales de una naviera (D-35), en su orden. */
export const cruiseLineInclusionSchema = z.object({
  item: inclusionItemSchema,
  kind: z.enum(INCLUSION_KINDS),
  detail: z.string().nullable(),
});
export type CruiseLineInclusion = z.infer<typeof cruiseLineInclusionSchema>;
export const cruiseLineInclusionsResponseSchema = z.object({
  data: z.array(cruiseLineInclusionSchema),
});
export type CruiseLineInclusionsResponse = z.infer<typeof cruiseLineInclusionsResponseSchema>;

export interface SaveCruiseLineInclusionsRequest {
  /** Todos los ítems de la naviera, en su orden: reemplaza la lista. */
  items: { inclusionItemId: string; kind: InclusionKind; detail: string | null }[];
}
