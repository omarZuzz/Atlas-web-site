import type { HeroSlideLink } from '@/data/hero-slides';

/** URL del botón de un banner: el buscador filtrado o la ficha de un crucero. */
export const heroSlideHref = (link: HeroSlideLink): string => {
  if (link.kind === 'package') return `/cruceros/${encodeURIComponent(link.slug)}`;
  const params = new URLSearchParams();
  if (link.region) params.set('region', link.region);
  if (link.month) params.set('month', link.month);
  if (link.cruiseLine) params.set('cruiseLine', link.cruiseLine);
  const query = params.toString();
  return query ? `/buscar?${query}` : '/buscar';
};

/** Índice del banner siguiente o anterior, dando la vuelta al llegar a un extremo. */
export const wrapIndex = (index: number, total: number): number =>
  total > 0 ? ((index % total) + total) % total : 0;
