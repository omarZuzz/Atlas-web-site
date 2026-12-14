import type { PublicPackageCard, PublicPackageFilters } from '@atlas/shared';

/**
 * "Diseña tu próxima historia" (D-81): filtra en el navegador las tarjetas ya cargadas por región y
 * por mes de zarpe. Cada tarjeta trae sus salidas a la venta, así que no hace falta otra petición.
 */

type Region = PublicPackageFilters['regions'][number];

export interface StoryFilter {
  region?: string | null;
  /** `AAAA-MM`. */
  month?: string | null;
}

export interface RegionTile {
  slug: string;
  name: string;
  cover: Region['cover'];
  count: number;
}

const departsIn = (card: PublicPackageCard, month: string) =>
  card.departureDates.some((date) => date.startsWith(`${month}-`));

/** Tarjetas de una región y un mes (cada criterio es opcional). */
export const cardsFor = (
  cards: readonly PublicPackageCard[],
  { region, month }: StoryFilter,
): PublicPackageCard[] =>
  cards.filter(
    (card) => (!region || card.region.slug === region) && (!month || departsIn(card, month)),
  );

/**
 * Regiones con cruceros para el mes elegido (o para cualquier mes), en el orden del panel, con su
 * contador y una portada de esa selección. Una región sin cruceros no aparece.
 */
export const regionTiles = (
  regions: readonly Region[],
  cards: readonly PublicPackageCard[],
  month: string | null,
): RegionTile[] =>
  regions
    .map((region) => {
      const matches = cardsFor(cards, { region: region.slug, month });
      return {
        slug: region.slug,
        name: region.name,
        // La portada del primer crucero de la selección que tenga una; si no, la de la API.
        cover: matches.find((card) => card.cover)?.cover ?? region.cover,
        count: matches.length,
      };
    })
    .filter((tile) => tile.count > 0);

const SHORT_MONTHS = [
  'Ene.',
  'Feb.',
  'Mar.',
  'Abr.',
  'May.',
  'Jun.',
  'Jul.',
  'Ago.',
  'Sep.',
  'Oct.',
  'Nov.',
  'Dic.',
] as const;

/** `2027-01` → `Ene.` (el chip del mes; el año va en la etiqueta accesible). */
export const shortMonth = (month: string): string =>
  SHORT_MONTHS[Number(month.slice(5, 7)) - 1] ?? month;

/** Enlace al buscador con los mismos filtros. */
export const searchHref = ({ region, month }: StoryFilter): string => {
  const params = new URLSearchParams();
  if (region) params.set('region', region);
  if (month) params.set('month', month);
  const query = params.toString();
  return query ? `/buscar?${query}` : '/buscar';
};
