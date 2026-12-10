import {
  ApiRoutes,
  CacheTags,
  exchangeRateCurrentResponseSchema,
  type CurrentExchangeRate,
} from '@atlas/shared';
import { apiClient } from '@/lib/api-client';

/** La API revalida el tag al cambiar el dólar o la configuración; esto es solo un respaldo. */
const FALLBACK_REVALIDATE_SECONDS = 1800;

/**
 * Tipo de cambio para las páginas públicas (Server Components, ISR con el tag `exchange-rate`).
 * Si la API no responde, devuelve `null` y la página muestra solo USD (HU-CRU-14 · criterio 3).
 */
export async function getPublicExchangeRate(): Promise<CurrentExchangeRate | null> {
  try {
    const { current } = await apiClient.get(ApiRoutes.exchangeRateCurrent, {
      schema: exchangeRateCurrentResponseSchema,
      next: { tags: [CacheTags.exchangeRate], revalidate: FALLBACK_REVALIDATE_SECONDS },
    });
    return current;
  } catch {
    return null;
  }
}
