import type { PublicPackageCard } from '@atlas/shared';
import { formatUsd } from '@/lib/format';

/** "Miami, Bimini & Cozumel": la ruta de la banda dorada de la tarjeta. */
export const routeLabel = (ports: readonly string[]): string => {
  if (ports.length <= 1) return ports[0] ?? '';
  return `${ports.slice(0, -1).join(', ')} & ${ports[ports.length - 1]}`;
};

/** Precio "desde" en pantalla; el USD llega como texto decimal desde la API. */
export const priceLabel = (minPriceUsd: string | null): string | null => {
  if (minPriceUsd === null) return null;
  const value = Number(minPriceUsd);
  return Number.isFinite(value) ? formatUsd(value) : null;
};

export interface ChipOption {
  value: string;
  label: string;
}

/**
 * Opciones de un filtro sacadas de las tarjetas cargadas, sin repetir y en el orden en que
 * aparecen: así ningún chip deja el carrusel vacío.
 */
export const optionsFrom = (
  cards: readonly PublicPackageCard[],
  pick: (card: PublicPackageCard) => ChipOption,
): ChipOption[] => {
  const seen = new Map<string, ChipOption>();
  for (const card of cards) {
    const option = pick(card);
    if (!seen.has(option.value)) seen.set(option.value, option);
  }
  return [...seen.values()];
};
