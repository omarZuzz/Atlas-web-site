import { z } from 'zod';
import { PENALTY_TYPES } from '../policies/cancellation-tiers.js';
import { mediaFileSchema } from './media.schema.js';
import { paginatedResponseSchema } from './pagination.schema.js';

/** Naviera (HU-CRU-01). Los montos son texto decimal en USD. */
export const cruiseLineSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** `null` solo si el archivo ya no existe (no debería pasar: la base lo impide). */
  logo: mediaFileSchema.nullable(),
  tipsPrepaidPerNightUsd: z.string().nullable(),
  tipsOnboardPerNightUsd: z.string().nullable(),
  tipsNotes: z.string().nullable(),
  isActive: z.boolean(),
  /** Barcos registrados: con barcos no se elimina (criterio 3). */
  shipCount: z.number().int(),
  updatedAt: z.string(),
});
export type CruiseLine = z.infer<typeof cruiseLineSchema>;
export const cruiseLineListResponseSchema = paginatedResponseSchema(cruiseLineSchema);
export type CruiseLineListResponse = z.infer<typeof cruiseLineListResponseSchema>;

export interface SaveCruiseLineRequest {
  name: string;
  logoMediaId: string;
  tipsPrepaidPerNightUsd: string | null;
  tipsOnboardPerNightUsd: string | null;
  tipsNotes: string | null;
}

export const cancellationTierSchema = z.object({
  daysBeforeMin: z.number().int(),
  daysBeforeMax: z.number().int().nullable(),
  penaltyType: z.enum(PENALTY_TYPES),
  penaltyValue: z.string(),
});
export type CancellationTier = z.infer<typeof cancellationTierSchema>;

/** Plantilla de política de cancelación de la naviera, por rango de noches (HU-CRU-01, 22). */
export const cancellationPolicySchema = z.object({
  id: z.string(),
  cruiseLineId: z.string(),
  name: z.string(),
  minNights: z.number().int().nullable(),
  maxNights: z.number().int().nullable(),
  isActive: z.boolean(),
  /** Ordenados de más días a menos (como se muestran). */
  tiers: z.array(cancellationTierSchema),
  updatedAt: z.string(),
});
export type CancellationPolicy = z.infer<typeof cancellationPolicySchema>;
export const cancellationPolicyListResponseSchema = z.object({
  data: z.array(cancellationPolicySchema),
});
export type CancellationPolicyListResponse = z.infer<typeof cancellationPolicyListResponseSchema>;

export interface SaveCancellationPolicyRequest {
  name: string;
  minNights: number | null;
  maxNights: number | null;
  isActive: boolean;
  tiers: CancellationTier[];
}
