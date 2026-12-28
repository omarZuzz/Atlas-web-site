import { z } from 'zod';

/** Filtro de estado de los listados de catálogos (`?status=`). */
export const CATALOG_STATUS_FILTERS = ['active', 'inactive', 'all'] as const;
export type CatalogStatusFilter = (typeof CATALOG_STATUS_FILTERS)[number];

/** Opción de un selector de registros nuevos: solo activos (y, si aplica, vigentes). */
export const catalogOptionSchema = z.object({ id: z.string(), name: z.string() });
export type CatalogOption = z.infer<typeof catalogOptionSchema>;
export const catalogOptionsResponseSchema = z.object({ data: z.array(catalogOptionSchema) });
export type CatalogOptionsResponse = z.infer<typeof catalogOptionsResponseSchema>;

/** PUT `.../order`: todos los ids, en el orden nuevo. */
export interface CatalogOrderRequest {
  ids: string[];
}

/** PATCH `.../:id/active` */
export interface CatalogActiveRequest {
  isActive: boolean;
}
