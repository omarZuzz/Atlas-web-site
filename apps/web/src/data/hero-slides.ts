/**
 * Banners del carrusel del inicio (D-84). Por ahora se editan aquí, en el código; más adelante
 * pasarán al panel. Cada banner se muestra en el orden de la lista.
 *
 * Cómo agregar uno:
 * 1. Copia las imágenes en `apps/web/public/images/hero/` (`.webp`): una horizontal para
 *    computador (1920 × 907) y, si quieres, una vertical para celular (780 × 1200). La de
 *    celular también es la miniatura de "Destinos estrella"; si falta, se usa la de computador.
 * 2. Agrega un objeto a `heroSlides` con sus textos y a dónde lleva el botón:
 *    - `{ kind: 'search', region: 'caribe' }` abre el buscador con los cruceros de esa región.
 *      También acepta `cruiseLine` (id de la naviera) y `month` (`AAAA-MM`), solos o juntos.
 *    - `{ kind: 'package', slug: 'caribe-miami-florida-2027' }` abre la ficha de ese crucero.
 *      Si el crucero se despublica, su ficha da 404: cambia o quita el banner.
 */

export type HeroSlideLink =
  | { kind: 'search'; region?: string; cruiseLine?: string; month?: string }
  | { kind: 'package'; slug: string };

export interface HeroSlide {
  /** Único: identifica el banner en el carrusel. */
  id: string;
  /** Texto pequeño sobre el título. */
  eyebrow: string;
  title: string;
  image: { desktop: string; mobile?: string };
  cta: { label: string; link: HeroSlideLink };
}

export const heroSlides: HeroSlide[] = [
  {
    id: 'punta-cana',
    eyebrow: 'Por el Caribe',
    title: 'Punta Cana',
    image: { desktop: '/images/hero/hero-principal.webp' },
    cta: { label: 'Ver cruceros', link: { kind: 'search', region: 'caribe' } },
  },
  // TODO(contenido): los demás banners (imágenes, textos y enlace) los define Atlas.
];

/** Segundos que se ve cada banner antes de pasar al siguiente. */
export const HERO_AUTOPLAY_SECONDS = 7;
