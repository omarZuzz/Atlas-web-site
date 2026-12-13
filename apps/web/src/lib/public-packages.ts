import {
  ApiRoutes,
  CacheTags,
  publicPackageFiltersSchema,
  type PublicPackageFilters,
} from '@atlas/shared';
import { apiClient } from '@/lib/api-client';

/** La API revalida el tag `packages` al publicar, editar o vencer; esto es solo un respaldo. */
const FALLBACK_REVALIDATE_SECONDS = 3600;

/**
 * Regiones, meses y navieras con cruceros a la venta (D-77), para el menú "Destinos" y
 * "Diseña tu próxima historia". Si la API no responde, devuelve `null` y el sitio sigue en pie.
 */
export async function getPublicPackageFilters(): Promise<PublicPackageFilters | null> {
  try {
    return await apiClient.get(ApiRoutes.publicPackageFilters, {
      schema: publicPackageFiltersSchema,
      next: { tags: [CacheTags.packages], revalidate: FALLBACK_REVALIDATE_SECONDS },
    });
  } catch {
    return null;
  }
}
