import {
  ApiRoutes,
  CacheTags,
  publicPackageFiltersSchema,
  publicPackageListResponseSchema,
  publicPackageResponseSchema,
  type PublicPackageCard,
  type PublicPackageFilters,
  type PublicPackageListQuery,
  type PublicPackageListResponse,
  type PublicPackageResponse,
} from '@atlas/shared';
import { ApiClientError, apiClient } from '@/lib/api-client';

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

/**
 * Una página del buscador, con su paginación. `null` si la API no responde, para que el buscador
 * avise en vez de decir que no hay cruceros.
 */
export async function searchPublicPackages(
  query: PublicPackageListQuery,
): Promise<PublicPackageListResponse | null> {
  try {
    return await apiClient.get(ApiRoutes.publicPackages, {
      schema: publicPackageListResponseSchema,
      query: { ...query },
      next: cache,
    });
  } catch {
    return null;
  }
}

/**
 * Respaldo de la ficha: la API revalida `package:<slug>` al publicar, editar o vencer, pero una
 * fecha límite puede cumplirse entre dos ejecuciones de la tarea (HU-CRU-31 · criterio 6).
 */
const DETAIL_REVALIDATE_SECONDS = 300;

/**
 * Ficha pública de un crucero, o `{ kind: 'redirect' }` si el slug cambió. `null` si no existe o
 * ya no se ve en el sitio (404). Otros errores se lanzan: con ISR, Next sigue sirviendo la última
 * versión buena de la página si la API no responde al regenerarla.
 */
export async function getPublicPackage(slug: string): Promise<PublicPackageResponse | null> {
  try {
    return await apiClient.get(`${ApiRoutes.publicPackages}/${encodeURIComponent(slug)}`, {
      schema: publicPackageResponseSchema,
      next: { tags: [CacheTags.package(slug)], revalidate: DETAIL_REVALIDATE_SECONDS },
    });
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) return null;
    throw error;
  }
}
