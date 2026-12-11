import { z } from 'zod';
import { INCLUSION_KINDS } from '../policies/inclusion-rules.js';
import { PENALTY_TYPES } from '../policies/cancellation-tiers.js';
import { PACKAGE_VISIBLE_STATUSES } from '../policies/package-rules.js';
import { mediaFileSchema } from './media.schema.js';
import { packageContentSchema } from './package-content.schema.js';
import { packageDatesSchema } from './package-dates.schema.js';
import { packageTravelSchema } from './package-travel.schema.js';
import { paginatedResponseSchema } from './pagination.schema.js';

const option = z.object({ id: z.string(), name: z.string() });

/** HU-CRU-10 · criterio 1: lo que se ve del barco al elegirlo. */
export const shipPreviewSchema = z.object({
  id: z.string(),
  name: z.string(),
  cruiseLine: z.object({ id: z.string(), name: z.string(), logo: mediaFileSchema.nullable() }),
  cover: mediaFileSchema.nullable(),
  yearBuilt: z.number().int(),
  yearRenovated: z.number().int().nullable(),
  tonnage: z.number().int(),
  maxPassengers: z.number().int(),
  spaceRatio: z.number().int().nullable(),
  isActive: z.boolean(),
});
export type ShipPreview = z.infer<typeof shipPreviewSchema>;

/** Fila del listado mínimo del panel (el listado completo llega en el módulo 07). */
export const packageListItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  slug: z.string(),
  shipName: z.string(),
  cruiseLineName: z.string(),
  status: z.enum(PACKAGE_VISIBLE_STATUSES),
  updatedAt: z.string(),
});
export type PackageListItem = z.infer<typeof packageListItemSchema>;
export const packageListResponseSchema = paginatedResponseSchema(packageListItemSchema);
export type PackageListResponse = z.infer<typeof packageListResponseSchema>;

/** Paquete para el formulario (`GET /admin/packages/:id`). Montos en USD como texto decimal. */
export const packageDetailSchema = packageDatesSchema
  .merge(packageTravelSchema)
  .merge(packageContentSchema)
  .extend({
    id: z.string(),
    status: z.enum(PACKAGE_VISIBLE_STATUSES),
    /** Se reenvía en cada PUT: si cambió, la API responde 409 (RNF-CRU-15). */
    updatedAt: z.string(),
    createdAt: z.string(),
    ship: shipPreviewSchema,
    title: z.string(),
    slug: z.string(),
    summary: z.string(),
    description: z.string(),
    region: option,
    departurePort: option.extend({ countryCode: z.string() }),
    specialEvent: option.nullable(),
    durationDays: z.number().int(),
    durationNights: z.number().int(),
    cover: mediaFileSchema.nullable(),
    pdf: mediaFileSchema.nullable(),
    pdfUrl: z.string().nullable(),
    badges: z.array(z.string()),
    metaTitle: z.string().nullable(),
    metaDescription: z.string().nullable(),
    /** Copiados de la naviera al crear (criterio 1); se editan en el paso 7. */
    tips: z.object({
      included: z.boolean(),
      prepaidPerNightUsd: z.string().nullable(),
      onboardPerNightUsd: z.string().nullable(),
    }),
    conditionsBody: z.string().nullable(),
    cancellationTiers: z.array(
      z.object({
        daysBeforeMin: z.number().int(),
        daysBeforeMax: z.number().int().nullable(),
        penaltyType: z.enum(PENALTY_TYPES),
        penaltyValue: z.string(),
      }),
    ),
    inclusions: z.array(
      z.object({
        itemId: z.string(),
        label: z.string(),
        kind: z.enum(INCLUSION_KINDS),
        detail: z.string().nullable(),
      }),
    ),
  });
export type PackageDetail = z.infer<typeof packageDetailSchema>;

/** D-47: para crear el borrador se piden barco, título, región, puerto de salida y noches. */
export interface CreatePackageRequest {
  shipId: string;
  title: string;
  regionId: string;
  departurePortId: string;
  durationNights: number;
}

export const createdPackageSchema = z.object({ id: z.string() });

/** Paso 1. Resumen y descripción pueden ir vacíos en el borrador. */
export interface SavePackageGeneralRequest {
  updatedAt: string;
  shipId: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  regionId: string;
  departurePortId: string;
  specialEventId: string | null;
  durationDays: number;
  durationNights: number;
  /** Marcada, el itinerario no cambia los días ni las noches (HU-CRU-15 · criterio 3). */
  durationIsManual: boolean;
  coverMediaId: string | null;
  pdfMediaId: string | null;
  pdfUrl: string | null;
  badges: string[];
  metaTitle: string | null;
  metaDescription: string | null;
}

/** HU-CRU-10 · criterio 2. */
export const slugCheckResponseSchema = z.object({
  slug: z.string(),
  available: z.boolean(),
  /** Primer slug libre (`base-2`, `base-3`…); igual a `slug` si está libre. */
  suggestion: z.string(),
});
export type SlugCheckResponse = z.infer<typeof slugCheckResponseSchema>;
