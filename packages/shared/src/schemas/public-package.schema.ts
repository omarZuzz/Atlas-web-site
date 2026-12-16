import { z } from 'zod';
import { PENALTY_TYPES } from '../policies/cancellation-tiers.js';
import { PACKAGE_DATE_MODES } from '../policies/departure-rules.js';
import { INCLUSION_KINDS } from '../policies/inclusion-rules.js';
import { ITINERARY_DAY_TYPES } from '../policies/itinerary-rules.js';
import { CRUISE_TYPES, type CruiseType } from '../policies/ship-rules.js';
import { packageExtraSchema } from './package-content.schema.js';
import { packageFareSchema, packageFareVariantSchema } from './package-dates.schema.js';
import { flightSegmentSchema, hotelStaySchema } from './package-travel.schema.js';
import { paginatedResponseSchema } from './pagination.schema.js';

/**
 * Sitio público (D-77): lo que la web muestra de los paquetes publicados. Solo lectura y sin
 * sesión. Fechas `AAAA-MM-DD`; montos USD como texto decimal (el CLP lo calcula la web).
 */

/** Orden del listado público. */
export const PUBLIC_PACKAGE_SORTS = ['next-departure', 'price-asc', 'recent'] as const;
export type PublicPackageSort = (typeof PUBLIC_PACKAGE_SORTS)[number];

/** `?month=AAAA-MM`: paquetes con alguna salida a la venta ese mes. */
export const PUBLIC_MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Meses que el filtro "Por mes" ofrece, desde el mes en curso. */
export const PUBLIC_FILTER_MONTHS = 12;

/** Imagen pública: sin los datos internos del archivo. */
export const publicImageSchema = z.object({
  url: z.string(),
  altText: z.string().nullable(),
  width: z.number().int().nullable(),
  height: z.number().int().nullable(),
});
export type PublicImage = z.infer<typeof publicImageSchema>;

const cruiseLineSchema = z.object({
  id: z.string(),
  name: z.string(),
  logo: publicImageSchema.nullable(),
});

/** Tarjeta de paquete (inicio, "Diseña tu próxima historia", buscador). */
export const publicPackageCardSchema = z.object({
  slug: z.string(),
  title: z.string(),
  summary: z.string(),
  durationDays: z.number().int(),
  durationNights: z.number().int(),
  badges: z.array(z.string()),
  /** Precio "desde" por persona (caché `packages.min_price_usd`, RNF-CRU-09). */
  minPriceUsd: z.string().nullable(),
  nextDepartureDate: z.string().nullable(),
  /** Salidas a la venta, por fecha. */
  departureDates: z.array(z.string()),
  /** Portada del paquete o, si no tiene, la del barco. */
  cover: publicImageSchema.nullable(),
  /** D-86: el tipo de crucero es el de su barco. */
  cruiseType: z.enum(CRUISE_TYPES),
  ship: z.object({ name: z.string() }),
  cruiseLine: cruiseLineSchema,
  region: z.object({ slug: z.string(), name: z.string() }),
  /** Puertos de la ruta en orden, sin repetir (empieza por el de salida). */
  ports: z.array(z.string()),
});
export type PublicPackageCard = z.infer<typeof publicPackageCardSchema>;

/** `GET /packages` */
export const publicPackageListResponseSchema = paginatedResponseSchema(publicPackageCardSchema);
export type PublicPackageListResponse = z.infer<typeof publicPackageListResponseSchema>;

/** Filtros de `GET /packages` (viajan en la URL del sitio). */
export interface PublicPackageListQuery {
  page?: number;
  pageSize?: number;
  /** Slug de la región. */
  region?: string;
  cruiseLineId?: string;
  /** `AAAA-MM`. */
  month?: string;
  /** D-86: marítimo o fluvial. */
  cruiseType?: CruiseType;
  sort?: PublicPackageSort;
}

/** `GET /packages/filters`: solo opciones con paquetes a la venta, con su contador real. */
export const publicPackageFiltersSchema = z.object({
  /** En el orden del panel de regiones. */
  regions: z.array(
    z.object({
      slug: z.string(),
      name: z.string(),
      packageCount: z.number().int(),
      /** Portada del paquete con la salida más próxima de la región. */
      cover: publicImageSchema.nullable(),
    }),
  ),
  /** Los próximos 12 meses desde el actual, incluidos los que no tienen paquetes (contador 0). */
  months: z.array(z.object({ month: z.string(), packageCount: z.number().int() })),
  /** Por nombre. */
  cruiseLines: cruiseLineSchema
    .extend({
      packageCount: z.number().int(),
      departureCount: z.number().int(),
      minPriceUsd: z.string().nullable(),
    })
    .array(),
  /** D-86: solo los tipos con cruceros a la venta, marítimo primero. */
  cruiseTypes: z.array(
    z.object({ cruiseType: z.enum(CRUISE_TYPES), packageCount: z.number().int() }),
  ),
});
export type PublicPackageFilters = z.infer<typeof publicPackageFiltersSchema>;

/** Ficha pública: solo salidas a la venta y las tarifas, cabinas y hoteles que les corresponden. */
export const publicPackageDetailSchema = z.object({
  slug: z.string(),
  title: z.string(),
  summary: z.string(),
  /** HTML saneado al guardar (RNF-CRU-01). */
  description: z.string(),
  durationDays: z.number().int(),
  durationNights: z.number().int(),
  badges: z.array(z.string()),
  metaTitle: z.string().nullable(),
  metaDescription: z.string().nullable(),
  cover: publicImageSchema.nullable(),
  /** PDF subido o enlace externo; null si no hay. */
  brochureUrl: z.string().nullable(),
  region: z.object({ slug: z.string(), name: z.string() }),
  specialEvent: z.string().nullable(),
  departurePort: z.object({ name: z.string(), countryCode: z.string() }),
  ship: z.object({
    name: z.string(),
    cruiseType: z.enum(CRUISE_TYPES),
    cover: publicImageSchema.nullable(),
    yearBuilt: z.number().int(),
    yearRenovated: z.number().int().nullable(),
    /** D-86: null en los barcos fluviales que no lo informan. */
    tonnage: z.number().int().nullable(),
    maxPassengers: z.number().int(),
    spaceRatio: z.number().int().nullable(),
  }),
  cruiseLine: cruiseLineSchema,
  minPriceUsd: z.string().nullable(),
  nextDepartureDate: z.string().nullable(),
  dateMode: z.enum(PACKAGE_DATE_MODES),
  faresByDeparture: z.boolean(),
  departures: z.array(
    z.object({
      id: z.string(),
      departureDate: z.string(),
      returnDate: z.string(),
      priceFromUsd: z.string().nullable(),
      taxesUsd: z.string().nullable(),
    }),
  ),
  fareVariants: z.array(packageFareVariantSchema),
  fares: z.array(packageFareSchema.omit({ id: true })),
  cabinCategories: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      description: z.string().nullable(),
      sizeMinM2: z.string().nullable(),
      sizeMaxM2: z.string().nullable(),
      photo: publicImageSchema.nullable(),
    }),
  ),
  itineraryDays: z.array(
    z.object({
      dayNumber: z.number().int(),
      dayType: z.enum(ITINERARY_DAY_TYPES),
      port: z.object({ name: z.string(), countryCode: z.string() }).nullable(),
      arrivalTime: z.string().nullable(),
      departureTime: z.string().nullable(),
      note: z.string().nullable(),
      /** La propia del día o, si no tiene, la primera foto del puerto. */
      image: publicImageSchema.nullable(),
      /** La propia del día o, si no tiene, la descripción corta del puerto. */
      description: z.string().nullable(),
    }),
  ),
  includesFlights: z.boolean(),
  flights: z.array(flightSegmentSchema),
  hotelStays: z.array(hotelStaySchema),
  transfers: z.array(z.string()),
  routeMap: publicImageSchema.nullable(),
  routeMapMobile: publicImageSchema.nullable(),
  inclusions: z.array(
    z.object({ label: z.string(), kind: z.enum(INCLUSION_KINDS), detail: z.string().nullable() }),
  ),
  highlights: z.array(
    z.object({
      title: z.string(),
      description: z.string().nullable(),
      image: publicImageSchema.nullable(),
    }),
  ),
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
  extras: z.array(packageExtraSchema),
});
export type PublicPackageDetail = z.infer<typeof publicPackageDetailSchema>;

/**
 * `GET /packages/:slug`: la ficha o, si el slug cambió (HU-CRU-25 · criterio 6), el slug actual
 * para que la web redirija con 301. Un paquete que no se ve en el sitio responde 404.
 */
export const publicPackageResponseSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('package'), package: publicPackageDetailSchema }),
  z.object({ kind: z.literal('redirect'), slug: z.string() }),
]);
export type PublicPackageResponse = z.infer<typeof publicPackageResponseSchema>;
