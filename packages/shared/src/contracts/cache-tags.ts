/**
 * Tags de caché de Next.js (ISR) que la API revalida con `WEB_REVALIDATE_URL`.
 * La web los usa en `next: { tags }` y la API los envía al revalidar: deben coincidir.
 */
export const CacheTags = {
  /** Tipo de cambio vigente y su configuración (HU-CRU-41 · criterio 3). */
  exchangeRate: 'exchange-rate',
  /** Ficha pública de un paquete (D-12). */
  package: (slug: string) => `package:${slug}`,
} as const;
