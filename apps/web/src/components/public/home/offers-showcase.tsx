'use client';

import type { PublicPackageCard as Card } from '@atlas/shared';
import { type ReactNode, useState } from 'react';
import { homeCopy } from '@/data/home-copy';
import { type ChipOption, optionsFrom } from '@/lib/package-card';
import { useScrollCarousel } from '@/lib/use-scroll-carousel';
import { CarouselArrow } from './carousel-arrow';
import { PackageCard } from './package-card';

const pickers = {
  region: (card: Card): ChipOption => ({ value: card.region.slug, label: card.region.name }),
  cruiseLine: (card: Card): ChipOption => ({
    value: card.cruiseLine.id,
    label: card.cruiseLine.name,
  }),
} as const;

/**
 * Columna editorial + chips + carrusel de cruceros ("Viajes y cruceros 2027" y "La expresión más
 * refinada de viajar"). Los chips salen de las tarjetas cargadas y filtran sin otra petición.
 */
export function OffersShowcase({
  aside,
  cards,
  groupBy,
  copy,
}: {
  aside: ReactNode;
  cards: Card[];
  groupBy: keyof typeof pickers;
  copy: { filterLabel: string; all: string; allTitle: string };
}) {
  const pick = pickers[groupBy];
  const options = optionsFrom(cards, pick);
  const [selected, setSelected] = useState<string | null>(null);
  const visible = selected ? cards.filter((card) => pick(card).value === selected) : cards;
  const title = options.find((option) => option.value === selected)?.label ?? copy.allTitle;
  const { trackRef, prev, next, canPrev, canNext } = useScrollCarousel(selected);

  const chip = (value: string | null, label: string) => {
    const active = value === selected;
    return (
      <li key={value ?? 'all'}>
        <button
          type="button"
          aria-pressed={active}
          onClick={() => setSelected(value)}
          className={`flex h-[37px] min-w-[129px] items-center justify-center whitespace-nowrap rounded-pill px-4 text-sm font-black transition ${active ? 'bg-navy text-white' : 'border border-gold-bright text-navy hover:bg-gold-bright/15'}`}
        >
          <span className="optical-center">{label}</span>
        </button>
      </li>
    );
  };

  return (
    <div className="site-container grid gap-8 xl:grid-cols-[400px_1fr] xl:gap-0 2xl:grid-cols-[440px_1fr]">
      <div className="xl:border-r-[3px] xl:border-gray-200 xl:pr-6 xl:pt-16">{aside}</div>

      <div className="min-w-0 xl:pl-12">
        {options.length > 1 && (
          <ul className="flex flex-wrap gap-4" aria-label={copy.filterLabel}>
            {chip(null, copy.all)}
            {options.map((option) => chip(option.value, option.label))}
          </ul>
        )}

        <h3 className="mb-5 mt-9 font-slab text-3xl font-bold text-navy">{title}</h3>

        {visible.length === 0 ? (
          <p className="rounded-card bg-white p-8 text-navy">{homeCopy.emptyPackages}</p>
        ) : (
          <div className="relative">
            <div ref={trackRef} className="scroll-track flex gap-7 pb-2">
              {visible.map((card) => (
                <PackageCard key={card.slug} card={card} />
              ))}
            </div>
            {(canPrev || canNext) && (
              <div className="hidden md:block">
                <CarouselArrow
                  direction="prev"
                  onClick={prev}
                  disabled={!canPrev}
                  className="absolute -left-4 top-[210px] z-10"
                />
                <CarouselArrow
                  direction="next"
                  onClick={next}
                  disabled={!canNext}
                  className="absolute -right-2 top-[210px] z-10"
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
