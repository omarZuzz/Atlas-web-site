import { z } from 'zod';
import { CRUISE_TYPES, type CruiseType } from '../policies/ship-rules.js';
import { mediaFileSchema } from './media.schema.js';
import { paginatedResponseSchema } from './pagination.schema.js';

export const shipImageSchema = z.object({
  media: mediaFileSchema,
  isCover: z.boolean(),
});
export type ShipImage = z.infer<typeof shipImageSchema>;

/** Fila del listado de barcos. */
export const shipSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  cruiseLine: z.object({ id: z.string(), name: z.string(), isActive: z.boolean() }),
  cruiseType: z.enum(CRUISE_TYPES),
  cover: mediaFileSchema.nullable(),
  imageCount: z.number().int(),
  /** Categorías activas: sin ninguna, el barco no aparece en el selector del paquete (D-36). */
  activeCabinCategoryCount: z.number().int(),
  spaceRatio: z.number().int().nullable(),
  isActive: z.boolean(),
  updatedAt: z.string(),
});
export type ShipSummary = z.infer<typeof shipSummarySchema>;
export const shipListResponseSchema = paginatedResponseSchema(shipSummarySchema);
export type ShipListResponse = z.infer<typeof shipListResponseSchema>;

/** Ficha del barco (HU-CRU-02). Medidas y montos como texto decimal. */
export const shipSchema = shipSummarySchema.extend({
  description: z.string(),
  videoUrl: z.string().nullable(),
  yearBuilt: z.number().int(),
  yearRenovated: z.number().int().nullable(),
  /** D-86: null en los barcos fluviales que no lo informan. */
  tonnage: z.number().int().nullable(),
  maxPassengers: z.number().int(),
  totalCabins: z.number().int().nullable(),
  crew: z.number().int().nullable(),
  lengthFt: z.string().nullable(),
  beamFt: z.string().nullable(),
  flag: z.string().nullable(),
  /** En el orden de la galería; exactamente una es portada. */
  images: z.array(shipImageSchema),
});
export type Ship = z.infer<typeof shipSchema>;

export interface SaveShipRequest {
  cruiseLineId: string;
  name: string;
  description: string;
  videoUrl: string | null;
  yearBuilt: number;
  yearRenovated: number | null;
  cruiseType: CruiseType;
  /** Obligatorio si `cruiseType` es `MARITIME` (D-86). */
  tonnage: number | null;
  maxPassengers: number;
  totalCabins: number | null;
  crew: number | null;
  lengthFt: string | null;
  beamFt: string | null;
  flag: string | null;
  /** En el orden de la galería. */
  images: { mediaId: string; isCover: boolean }[];
}

/** Categoría de cabina de un barco (HU-CRU-03). */
export const cabinCategorySchema = z.object({
  id: z.string(),
  shipId: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  sizeMinM2: z.string().nullable(),
  sizeMaxM2: z.string().nullable(),
  media: mediaFileSchema.nullable(),
  sortOrder: z.number().int(),
  isActive: z.boolean(),
  updatedAt: z.string(),
});
export type CabinCategory = z.infer<typeof cabinCategorySchema>;
export const cabinCategoryListResponseSchema = z.object({ data: z.array(cabinCategorySchema) });
export type CabinCategoryListResponse = z.infer<typeof cabinCategoryListResponseSchema>;

export interface SaveCabinCategoryRequest {
  name: string;
  description: string | null;
  sizeMinM2: string | null;
  sizeMaxM2: string | null;
  mediaId: string | null;
}
