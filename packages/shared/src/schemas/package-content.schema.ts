import { z } from 'zod';
import { PENALTY_TYPES, type CancellationTierInput } from '../policies/cancellation-tiers.js';
import { INCLUSION_KINDS, type InclusionKind } from '../policies/inclusion-rules.js';
import { highlightCardSchema } from './highlight-card.schema.js';

/** HU-CRU-23 · Adicional del paquete. Precio en USD como texto decimal. */
export const packageExtraSchema = z.object({
  name: z.string(),
  description: z.string().nullable(),
  priceUsd: z.string().nullable(),
  variantId: z.string().nullable(),
});
export type PackageExtra = z.infer<typeof packageExtraSchema>;

/** Pasos 5 a 7: lo que `GET /admin/packages/:id` agrega al detalle. */
export const packageContentSchema = z.object({
  highlights: z.array(highlightCardSchema),
  extras: z.array(packageExtraSchema),
  /** Texto actual de la plantilla general (D-44), para el aviso "Modificado respecto a la plantilla". */
  conditionTemplateBody: z.string().nullable(),
});

/** `GET /admin/packages/:id/cruise-line-defaults`: lo que se puede recargar de la naviera. */
export const packageCruiseLineDefaultsSchema = z.object({
  inclusions: z.array(
    z.object({
      itemId: z.string(),
      label: z.string(),
      kind: z.enum(INCLUSION_KINDS),
      detail: z.string().nullable(),
    }),
  ),
  /** Política que corresponde a las noches del paquete, o `null` si no hay. */
  cancellationTiers: z
    .array(
      z.object({
        daysBeforeMin: z.number().int(),
        daysBeforeMax: z.number().int().nullable(),
        penaltyType: z.enum(PENALTY_TYPES),
        penaltyValue: z.string(),
      }),
    )
    .nullable(),
  tips: z.object({
    prepaidPerNightUsd: z.string().nullable(),
    onboardPerNightUsd: z.string().nullable(),
  }),
});
export type PackageCruiseLineDefaults = z.infer<typeof packageCruiseLineDefaultsSchema>;

/** `PUT /admin/packages/:id/inclusions` (HU-CRU-19). Cada columna en su orden. */
export interface SavePackageInclusionsRequest {
  updatedAt: string;
  items: { inclusionItemId: string; kind: InclusionKind; detail: string | null }[];
}

/** `PUT /admin/packages/:id/highlights` (HU-CRU-20). Tarjetas en su orden. */
export interface SavePackageHighlightsRequest {
  updatedAt: string;
  cardIds: string[];
}

/** `PUT /admin/packages/:id/terms` (HU-CRU-21 a HU-CRU-23). */
export interface SavePackageTermsRequest {
  updatedAt: string;
  conditionsBody: string | null;
  cancellationTiers: CancellationTierInput[];
  tipsIncluded: boolean;
  tipsPrepaidPerNightUsd: string | null;
  tipsOnboardPerNightUsd: string | null;
  extras: PackageExtra[];
}
