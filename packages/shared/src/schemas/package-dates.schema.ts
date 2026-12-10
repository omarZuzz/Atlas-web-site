import { z } from 'zod';
import {
  DEPARTURE_STATUSES,
  PACKAGE_DATE_MODES,
  type DepartureStatus,
  type PackageDateMode,
} from '../policies/departure-rules.js';
import { mediaFileSchema } from './media.schema.js';

/** HU-CRU-12 · Salida del paquete. Fechas `AAAA-MM-DD`; montos USD como texto decimal. */
export const packageDepartureSchema = z.object({
  id: z.string(),
  departureDate: z.string(),
  returnDate: z.string(),
  /** Si la salida tiene tarifas, lo calcula la API desde la tarifa más baja (criterio 4). */
  priceFromUsd: z.string().nullable(),
  taxesUsd: z.string().nullable(),
  capacity: z.number().int().nullable(),
  status: z.enum(DEPARTURE_STATUSES),
  saleClosesAt: z.string().nullable(),
  /** `true` si alguna tarifa aplica a esta salida (propia o para todas). */
  hasFares: z.boolean(),
});
export type PackageDeparture = z.infer<typeof packageDepartureSchema>;

export const packageFareVariantSchema = z.object({ id: z.string(), name: z.string() });

/** HU-CRU-13 · Tarifa por cabina. Los totales los calcula la base (columnas generadas). */
export const packageFareSchema = z.object({
  id: z.string(),
  departureId: z.string().nullable(),
  cabinCategoryId: z.string(),
  variantId: z.string().nullable(),
  isGuaranteed: z.boolean(),
  occupancy: z.number().int(),
  programPriceUsd: z.string(),
  taxesUsd: z.string(),
  totalPerPersonUsd: z.string(),
  totalCabinUsd: z.string(),
  previousPriceUsd: z.string().nullable(),
});
export type PackageFare = z.infer<typeof packageFareSchema>;

/** Categorías del barco del paquete (criterio 3: vienen del barco y no se editan aquí). */
export const packageCabinCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  sizeMinM2: z.string().nullable(),
  sizeMaxM2: z.string().nullable(),
  photo: mediaFileSchema.nullable(),
  isActive: z.boolean(),
});
export type PackageCabinCategory = z.infer<typeof packageCabinCategorySchema>;

/** Paso 2 del formulario: lo que `GET /admin/packages/:id` agrega al detalle. */
export const packageDatesSchema = z.object({
  dateMode: z.enum(PACKAGE_DATE_MODES),
  faresByDeparture: z.boolean(),
  /** Menor precio "desde" entre salidas activas (HU-CRU-12 · criterio 4). */
  minPriceUsd: z.string().nullable(),
  nextDepartureDate: z.string().nullable(),
  departures: z.array(packageDepartureSchema),
  fareVariants: z.array(packageFareVariantSchema),
  fares: z.array(packageFareSchema),
  cabinCategories: z.array(packageCabinCategorySchema),
});

/** `PUT /admin/packages/:id/departures` (HU-CRU-11 y HU-CRU-12). */
export interface SavePackageDeparturesRequest {
  updatedAt: string;
  dateMode: PackageDateMode;
  faresByDeparture: boolean;
  departures: {
    /** `null` para una salida nueva. Las salidas que no se envían se eliminan con sus tarifas. */
    id: string | null;
    departureDate: string;
    returnDate: string;
    priceFromUsd: string | null;
    taxesUsd: string | null;
    capacity: number | null;
    status: DepartureStatus;
    saleClosesAt: string | null;
  }[];
}

/** `PUT /admin/packages/:id/fares` (HU-CRU-13). Reemplaza todas las tarifas del paquete. */
export interface SavePackageFaresRequest {
  updatedAt: string;
  fares: {
    cabinCategoryId: string;
    /** La variante se crea en línea por su nombre; `null` = sin variante. */
    variantName: string | null;
    departureId: string | null;
    isGuaranteed: boolean;
    occupancy: number;
    programPriceUsd: string;
    taxesUsd: string;
    previousPriceUsd: string | null;
  }[];
}
