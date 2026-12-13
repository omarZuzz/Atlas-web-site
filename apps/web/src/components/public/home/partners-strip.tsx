'use client';

import Image from 'next/image';
import { partnersCopy } from '@/data/home-copy';
import { useScrollCarousel } from '@/lib/use-scroll-carousel';
import { CarouselArrow } from './carousel-arrow';

/** Franja de logos de partners con flechas cuando no caben todos. */
export function PartnersStrip() {
  const { trackRef, prev, next, canPrev, canNext } = useScrollCarousel<HTMLUListElement>();
  const arrows = canPrev || canNext;

  return (
    <div className="relative mx-auto mt-12 max-w-[1589px] px-[clamp(16px,4vw,40px)]">
      <div className="rounded-strip bg-black/25 px-[72px] md:px-[70px]">
        <ul ref={trackRef} className="scroll-track flex justify-between gap-7">
          {partnersCopy.logos.map((logo) => (
            <li key={logo.name} className="shrink-0 snap-start">
              <Image
                src={logo.src}
                alt={logo.name}
                width={261}
                height={261}
                className="size-40 object-contain md:size-[200px] 2xl:size-[261px]"
              />
            </li>
          ))}
        </ul>
      </div>
      {arrows && (
        <>
          <CarouselArrow
            direction="prev"
            variant="large"
            onClick={prev}
            disabled={!canPrev}
            className="absolute left-[calc(clamp(16px,4vw,40px)+4px)] md:left-[calc(clamp(16px,4vw,40px)+16px)] top-1/2 z-10 -translate-y-1/2"
          />
          <CarouselArrow
            direction="next"
            variant="large"
            onClick={next}
            disabled={!canNext}
            className="absolute right-[calc(clamp(16px,4vw,40px)+4px)] md:right-[calc(clamp(16px,4vw,40px)+16px)] top-1/2 z-10 -translate-y-1/2"
          />
        </>
      )}
    </div>
  );
}
