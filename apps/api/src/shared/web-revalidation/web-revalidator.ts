/**
 * Puerto para regenerar páginas públicas de la web (ISR, D-12). Lo usan los módulos que cambian
 * contenido visible en el sitio. La implementación nunca lanza: si la web no responde, lo registra
 * en el log y la acción del usuario sigue.
 */
export interface WebRevalidator {
  /** Ficha pública de un paquete (tag `package:<slug>` y su ruta) y los listados (tag `packages`). */
  revalidatePackage(slug: string): Promise<void>;
  /** Todo precio en CLP del sitio (tag `exchange-rate`, HU-CRU-41 · criterio 3). */
  revalidateExchangeRate(): Promise<void>;
}

export const WEB_REVALIDATOR = Symbol('WEB_REVALIDATOR');
