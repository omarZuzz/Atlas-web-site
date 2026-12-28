'use client';

import type { PublicPackageDetail } from '@atlas/shared';
import Image from 'next/image';
import { cruiseCopy } from '@/data/cruise-copy';
import { mediaUrl } from '@/lib/media-url';
import { useScrollCarousel } from '@/lib/use-scroll-carousel';
import { CarouselArrow } from '../home/carousel-arrow';
import { SectionTitle } from './section-title';

/** Mínimo de tarjetas para mostrar el carrusel (HU-CRU-20 · criterio 2). */
export const MIN_HIGHLIGHTS = 3;

/** "Lo mejor del viaje": carrusel de tarjetas cuadradas con imagen y texto. */
export function Highlights({ cards }: { cards: PublicPackageDetail['highlights'] }) {
  const { trackRef, prev, next, canPrev, canNext } = useScrollCarousel<HTMLUListElement>();
  if (cards.length < MIN_HIGHLIGHTS) return null;
  return (
    <section aria-labelledby="mejor-title">
      <div className="flex items-center justify-between gap-4">
        <SectionTitle id="mejor-title">{cruiseCopy.highlights.title}</SectionTitle>
        {(canPrev || canNext) && (
          <div className="flex gap-2">
            <CarouselArrow direction="prev" onClick={prev} disabled={!canPrev} />
            <CarouselArrow direction="next" onClick={next} disabled={!canNext} />
          </div>
        )}
      </div>
      <ul ref={trackRef} className="scroll-track mt-4 flex gap-5 pb-2">
        {cards.map((card) => (
          <li
            key={card.title}
            className="w-[260px] shrink-0 snap-start overflow-hidden rounded-[23px] bg-white shadow-card"
          >
            <div className="relative aspect-square bg-navy">
              {card.image && (
                <Image
                  src={mediaUrl(card.image.url)}
                  alt=""
                  fill
                  sizes="260px"
                  className="object-cover"
                />
              )}
            </div>
            <div className="p-4">
              <h3 className="font-bold text-navy">{card.title}</h3>
              {card.description && <p className="mt-1 text-sm">{card.description}</p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
