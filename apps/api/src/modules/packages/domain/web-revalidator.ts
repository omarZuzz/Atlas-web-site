/**
 * Puerto para regenerar la ficha pública de un paquete (ISR, D-12). La implementación nunca
 * lanza: si la web no responde, lo registra en el log y la acción del usuario sigue.
 */
export interface WebRevalidator {
  revalidatePackage(slug: string): Promise<void>;
}

export const WEB_REVALIDATOR = Symbol('WEB_REVALIDATOR');
