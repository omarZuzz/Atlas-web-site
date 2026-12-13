import {
  ApiRoutes,
  CacheTags,
  publicPackageFiltersSchema,
  publicPackageListResponseSchema,
  type PublicPackageCard,
  type PublicPackageFilters,
  type PublicPackageListQuery,
} from '@atlas/shared';
import { apiClient } from '@/lib/api-client';

/** La API revalida el tag `packages` al publicar, editar o vencer; esto es solo un respaldo. */
const FALLBACK_REVALIDATE_SECONDS = 3600;

const cache = { tags: [CacheTags.packages], revalidate: FALLBACK_REVALIDATE_SECONDS };

/**
 * Regiones, meses y navieras con cruceros a la venta (D-77), para el menú "Destinos" y
 * "Diseña tu próxima historia". Si la API no responde, devuelve `null` y el sitio sigue en pie.
 */
export async function getPublicPackageFilters(): Promise<PublicPackageFilters | null> {
  try {
    return await apiClient.get(ApiRoutes.publicPackageFilters, {
      schema: publicPackageFiltersSchema,
      next: cache,
    });
  } catch {
    return null;
  }
}

/** Tarjetas de cruceros a la venta. Si la API no responde, una lista vacía. */
export async function listPublicPackages(
  query: PublicPackageListQuery,
): Promise<PublicPackageCard[]> {
  try {
    const response = await apiClient.get(ApiRoutes.publicPackages, {
      schema: publicPackageListResponseSchema,
      query: { ...query },
      next: cache,
    });
    return response.data;
  } catch {
    return [];
  }
}
