'use client';

import type { PublicPackageFilters } from '@atlas/shared';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { heroCopy } from '@/data/home-copy';
import { mediaUrl } from '@/lib/media-url';
import { useScrollCarousel } from '@/lib/use-scroll-carousel';
import { PlusIcon } from '../public-icons';
import { CarouselArrow } from './carousel-arrow';

type Region = PublicPackageFilters['regions'][number];

/**
 * Hero del inicio (D-80): muestra una región con cruceros a la venta y, a la derecha, las demás
 * como "Destinos estrella". Elegir una cambia la foto, el título y el enlace al buscador.
 */
export function Hero({ regions }: { regions: Region[] }) {
  const [index, setIndex] = useState(0);
  const { trackRef, prev, next, canPrev, canNext } = useScrollCarousel<HTMLUListElement>();
  const region = regions[index] ?? null;
  const image = region?.cover ? mediaUrl(region.cover.url) : heroCopy.fallbackImage;
  const position = regions.length > 1 ? index / (regions.length - 1) : 0;

  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden text-white md:min-h-[907px]"
    >
      <Image
        key={image}
        src={image}
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-20 object-cover"
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-navy/25" />
      {/* La portada del paquete puede traer texto propio: una sombra lateral deja leer el título. */}
      {region?.cover && (
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-r from-navy/90 via-navy/60 to-navy/10 xl:via-navy/45"
        />
      )}
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[338px] bg-gradient-hero-top" />

      <div className="site-container grid gap-10 pb-[190px] pt-[190px] xl:grid-cols-[1fr_790px] xl:pt-[200px]">
        <div className="min-w-0">
          <p className="optical-center text-xl font-bold uppercase text-shadow-photo md:text-[27px]">
            {region ? heroCopy.eyebrow(region.packageCount) : heroCopy.fallback.eyebrow}
          </p>
          <h1
            id="hero-title"
            className="mt-4 break-words font-serif text-[clamp(56px,8vw,154px)] font-bold uppercase leading-[0.885] text-shadow-hero"
          >
            {region ? region.name : heroCopy.fallback.title}
          </h1>
          <span aria-hidden className="mt-8 block h-[7px] w-[182px] bg-gold-bright" />
          {region && (
            <Link
              href={`/buscar?region=${encodeURIComponent(region.slug)}`}
              className="mt-8 inline-flex h-[47px] items-center gap-2 rounded-pill bg-gold px-6 text-lg font-black text-white transition hover:brightness-110"
            >
              <span className="optical-center">{heroCopy.cta}</span>
              <PlusIcon className="size-3" />
            </Link>
          )}
        </div>

        {regions.length > 1 && (
          <div className="min-w-0 xl:pt-[150px]">
            <h2 className="optical-center mb-4 text-2xl font-black uppercase text-shadow-photo md:text-[33px]">
              {heroCopy.starsTitle}
            </h2>
            <ul
              ref={trackRef}
              aria-label={heroCopy.starsLabel}
              className="scroll-track -m-1 grid auto-cols-[150px] grid-flow-col gap-2.5 p-1 sm:auto-cols-[190px]"
            >
              {regions.map((item, i) => (
                <li key={item.slug} className="snap-start">
                  <button
                    type="button"
                    aria-pressed={i === index}
                    aria-label={heroCopy.selectRegion(item.name)}
                    onClick={() => setIndex(i)}
                    className={`relative flex h-[212px] w-full items-end overflow-hidden rounded-card bg-navy p-3 text-left shadow-card transition-transform hover:-translate-y-1 sm:h-[269px] ${i === index ? 'outline outline-[3px] -outline-offset-[3px] outline-gold' : ''}`}
                  >
                    {item.cover && (
                      <Image
                        src={mediaUrl(item.cover.url)}
                        alt=""
                        fill
                        sizes="190px"
                        className="object-cover"
                      />
                    )}
                    <span className="relative font-condensed text-2xl font-bold uppercase leading-none text-shadow-photo">
                      {item.name}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex items-center gap-3 pl-2">
              <CarouselArrow direction="prev" variant="ghost" onClick={prev} disabled={!canPrev} />
              <CarouselArrow direction="next" variant="ghost" onClick={next} disabled={!canNext} />
              <div aria-hidden className="relative ml-5 h-px max-w-[574px] flex-1 bg-white">
                <span
                  className="absolute -top-[3px] h-1.5 w-6 bg-gold-bright transition-[left]"
                  style={{ left: `calc(${position} * (100% - 24px))` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
