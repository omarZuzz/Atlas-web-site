import { PAGINATION_MAX_PAGE_SIZE } from '@atlas/shared';
import { Certifications } from '@/components/public/home/certifications';
import { DesignYourStory } from '@/components/public/home/design-your-story';
import { Hero } from '@/components/public/home/hero';
import { heroSlides } from '@/data/hero-slides';
import { Newsletter } from '@/components/public/home/newsletter';
import { OffersShowcase } from '@/components/public/home/offers-showcase';
import { PartnersSection } from '@/components/public/home/partners-section';
import { ServicesBar } from '@/components/public/home/services-bar';
import { SignatureBanner } from '@/components/public/home/signature-banner';
import { luxuryCopy, monthlyOffersCopy } from '@/data/home-copy';
import { getPublicPackageFilters, listPublicPackages } from '@/lib/public-packages';

/** Cuántos cruceros carga cada carrusel. */
const CAROUSEL_SIZE = 12;

/**
 * Inicio (frame "index pc" del Figma). Todo crucero sale de la API: solo los que se ven en el
 * sitio (D-77). Se revalida con el tag `packages` al publicar, editar o vencer un paquete.
 */
export default async function HomePage() {
  const [filters, upcoming, recent] = await Promise.all([
    getPublicPackageFilters(),
    // "Diseña tu próxima historia" filtra en el navegador: carga de una vez hasta el máximo.
    listPublicPackages({ sort: 'next-departure', pageSize: PAGINATION_MAX_PAGE_SIZE }),
    listPublicPackages({ sort: 'recent', pageSize: CAROUSEL_SIZE }),
  ]);

  return (
    <>
      <Hero slides={heroSlides} />
      <ServicesBar />

      <section aria-labelledby="ofertas-title" className="bg-bg-soft pb-14 pt-16">
        <OffersShowcase
          cards={upcoming.slice(0, CAROUSEL_SIZE)}
          groupBy="region"
          copy={monthlyOffersCopy}
          aside={
            <>
              <p className="ml-2 text-lg font-bold text-gold-deep">{monthlyOffersCopy.eyebrow}</p>
              <h2
                id="ofertas-title"
                className="mt-2.5 max-w-[476px] font-serif text-[clamp(36px,3.65vw,70px)] font-bold uppercase leading-[1.2] text-navy"
              >
                {monthlyOffersCopy.title}
              </h2>
              <p className="ml-2 mt-6 text-lg font-bold md:text-[21px]">{monthlyOffersCopy.note}</p>
            </>
          }
        />
      </section>

      <SignatureBanner />

      <section aria-labelledby="lujo-title" className="bg-bg-soft pb-20">
        <OffersShowcase
          cards={recent}
          groupBy="cruiseLine"
          copy={luxuryCopy}
          aside={
            <>
              <h2
                id="lujo-title"
                className="max-w-[486px] font-serif text-[clamp(40px,4.1vw,79px)] font-bold leading-[1.11] text-navy xl:-mt-16"
              >
                {luxuryCopy.title}
              </h2>
              <p className="mt-1 max-w-[442px] text-lg leading-8 md:text-xl md:leading-[33px]">
                {luxuryCopy.text}
              </p>
              <p className="mt-10 text-lg font-bold md:text-[21px]">{luxuryCopy.claim}</p>
            </>
          }
        />
      </section>

      <DesignYourStory
        cards={upcoming}
        regions={filters?.regions ?? []}
        months={filters?.months ?? []}
      />

      <PartnersSection cruiseLines={filters?.cruiseLines ?? []} />
      <Newsletter />
      <Certifications />
    </>
  );
}
