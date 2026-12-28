'use client';

import type { PublicPackageCard, PublicPackageFilters } from '@atlas/shared';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { homeCopy, storyCopy } from '@/data/home-copy';
import { formatMonth } from '@/lib/format';
import { mediaUrl } from '@/lib/media-url';
import { cardsFor, type RegionTile, regionTiles, searchHref, shortMonth } from '@/lib/story-filter';
import { useScrollCarousel } from '@/lib/use-scroll-carousel';
import { PlusIcon } from '../public-icons';
import { CarouselArrow } from './carousel-arrow';
import { PackageCard } from './package-card';

type Tab = keyof typeof storyCopy.tabs;

/**
 * "Diseña tu próxima historia" (D-81): por destino o por mes de zarpe. Elegir una tarjeta de destino
 * (o un mes) muestra debajo los cruceros de esa selección, ya cargados desde la API.
 */
export function DesignYourStory({
  cards,
  regions,
  months,
}: {
  cards: PublicPackageCard[];
  regions: PublicPackageFilters['regions'];
  months: PublicPackageFilters['months'];
}) {
  const [tab, setTab] = useState<Tab>('regions');
  const [month, setMonth] = useState<string | null>(
    () => months.find((row) => row.packageCount > 0)?.month ?? null,
  );
  const [picked, setPicked] = useState<string | null>(null);

  const activeMonth = tab === 'months' ? month : null;
  const tiles = regionTiles(regions, cards, activeMonth);
  const selected = tiles.find((tile) => tile.slug === picked) ?? tiles[0] ?? null;
  const filter = { region: selected?.slug ?? null, month: activeMonth };
  const results = selected ? cardsFor(cards, filter) : [];

  const {
    trackRef: tilesRef,
    prev: tilesPrev,
    next: tilesNext,
    canPrev: tilesCanPrev,
    canNext: tilesCanNext,
  } = useScrollCarousel<HTMLUListElement>(`${tab}-${activeMonth}`);
  const {
    trackRef: resultsRef,
    prev: resultsPrev,
    next: resultsNext,
    canPrev: resultsCanPrev,
    canNext: resultsCanNext,
  } = useScrollCarousel(`${selected?.slug}-${activeMonth}`);

  return (
    <section aria-labelledby="story-title" className="bg-white pb-28 pt-20">
      <div className="site-container">
        <header className="text-center">
          <p className="text-lg font-bold uppercase text-gold-deep">{storyCopy.eyebrow}</p>
          <h2
            id="story-title"
            className="mt-1 font-serif text-[clamp(40px,4.1vw,79px)] font-bold leading-[1.06] text-navy"
          >
            {storyCopy.title}
          </h2>
        </header>

        <div
          role="group"
          aria-label={storyCopy.tabsLabel}
          className="mx-auto mt-12 flex w-fit max-w-full gap-3 overflow-x-auto rounded-full bg-bg-soft p-2 sm:gap-10"
        >
          {(Object.keys(storyCopy.tabs) as Tab[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
              className={`optical-center h-12 whitespace-nowrap rounded-[26px] px-5 text-base font-bold uppercase sm:h-14 sm:text-xl ${tab === key ? 'bg-navy text-white' : 'text-gray-600 hover:text-navy'}`}
            >
              {storyCopy.tabs[key]}
            </button>
          ))}
        </div>

        {tab === 'months' && (
          <ul
            aria-label={storyCopy.monthsLabel}
            className="scroll-track mx-auto mt-4 flex w-fit max-w-full gap-2 rounded-full bg-white px-4 py-2 shadow-soft"
          >
            {months.map((row) => {
              const active = row.month === month;
              return (
                <li key={row.month} className="shrink-0">
                  <button
                    type="button"
                    aria-pressed={active}
                    disabled={row.packageCount === 0}
                    aria-label={`${formatMonth(row.month)}, ${storyCopy.count(row.packageCount)}`}
                    title={formatMonth(row.month)}
                    onClick={() => setMonth(row.month)}
                    className={`optical-center h-9 w-[61px] rounded-[26px] text-base font-bold uppercase disabled:cursor-default disabled:opacity-40 ${active ? 'bg-navy text-white' : 'text-gray-600 enabled:hover:text-navy'}`}
                  >
                    {shortMonth(row.month)}
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {tiles.length === 0 ? (
          <p className="mx-auto mt-14 max-w-xl rounded-card bg-bg-soft p-8 text-center text-navy">
            {cards.length === 0 ? homeCopy.emptyPackages : storyCopy.emptyMonth}
          </p>
        ) : (
          <>
            <div className="relative mt-14">
              <ul
                ref={tilesRef}
                aria-label={storyCopy.regionsLabel}
                className="scroll-track flex gap-4"
              >
                {tiles.map((tile) => (
                  <li key={tile.slug} className="shrink-0 snap-start">
                    <RegionCard
                      tile={tile}
                      active={tile.slug === selected?.slug}
                      href={searchHref({ region: tile.slug, month: activeMonth })}
                      onSelect={() => setPicked(tile.slug)}
                    />
                  </li>
                ))}
              </ul>
              {(tilesCanPrev || tilesCanNext) && (
                <>
                  <CarouselArrow
                    direction="prev"
                    variant="large"
                    onClick={tilesPrev}
                    disabled={!tilesCanPrev}
                    className="absolute left-2 top-1/2 z-10 -translate-y-1/2 xl:-left-6"
                  />
                  <CarouselArrow
                    direction="next"
                    variant="large"
                    onClick={tilesNext}
                    disabled={!tilesCanNext}
                    className="absolute right-2 top-1/2 z-10 -translate-y-1/2 xl:-right-6"
                  />
                </>
              )}
            </div>

            {selected && (
              <div className="mt-16" aria-live="polite">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <h3 className="font-slab text-3xl font-bold text-navy">
                    {storyCopy.resultsTitle(
                      selected.name,
                      activeMonth ? formatMonth(activeMonth) : null,
                    )}
                  </h3>
                  <Link
                    href={searchHref(filter)}
                    className="text-base font-bold text-navy underline decoration-gold-bright decoration-2 underline-offset-4 hover:text-gold-deep"
                  >
                    {storyCopy.seeAll}
                  </Link>
                </div>
                <div className="relative mt-6">
                  <div ref={resultsRef} className="scroll-track flex gap-7 pb-2">
                    {results.map((card) => (
                      <PackageCard key={card.slug} card={card} />
                    ))}
                  </div>
                  {(resultsCanPrev || resultsCanNext) && (
                    <div className="hidden md:block">
                      <CarouselArrow
                        direction="prev"
                        onClick={resultsPrev}
                        disabled={!resultsCanPrev}
                        className="absolute -left-4 top-[210px] z-10"
                      />
                      <CarouselArrow
                        direction="next"
                        onClick={resultsNext}
                        disabled={!resultsCanNext}
                        className="absolute -right-2 top-[210px] z-10"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

/** Tarjeta vertical de destino: la elegida se ensancha y lleva "Explorar planes". */
function RegionCard({
  tile,
  active,
  href,
  onSelect,
}: {
  tile: RegionTile;
  active: boolean;
  href: string;
  onSelect: () => void;
}) {
  return (
    <article
      className={`relative isolate flex h-[440px] flex-col justify-end overflow-hidden rounded-[37px] bg-navy text-white transition-[width] duration-300 md:h-[540px] xl:h-[603px] ${active ? 'w-[min(590px,85vw)]' : 'w-[200px] md:w-[265px]'}`}
    >
      {tile.cover && (
        <Image
          src={mediaUrl(tile.cover.url)}
          alt=""
          fill
          sizes="590px"
          className="-z-20 object-cover"
        />
      )}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-b from-navy/30 via-transparent to-navy/80"
      />
      <span className="optical-center absolute left-6 top-5 grid h-[39px] place-items-center rounded-[18px] bg-gray-200/50 px-5 text-base font-bold uppercase shadow-card backdrop-blur-sm md:text-lg">
        {storyCopy.count(tile.count)}
      </span>

      <div className={active ? 'px-8 pb-7 md:px-10' : 'px-5 pb-16'}>
        <h3
          className={`font-serif font-bold uppercase leading-none ${active ? 'text-[clamp(40px,5vw,62px)]' : 'text-3xl md:text-[38px] md:leading-tight'}`}
        >
          {active ? (
            tile.name
          ) : (
            <button
              type="button"
              onClick={onSelect}
              aria-label={storyCopy.selectRegion(tile.name)}
              className="text-left uppercase after:absolute after:inset-0"
            >
              {tile.name}
            </button>
          )}
        </h3>
        {active && (
          <Link
            href={href}
            className="mx-auto mt-9 flex h-16 w-fit min-w-[min(317px,100%)] items-center justify-center gap-3 rounded-[40px] bg-gold px-6 text-xl font-black text-white transition hover:brightness-110 md:text-2xl"
          >
            <span className="optical-center">{storyCopy.explore}</span>
            <PlusIcon className="size-5" />
          </Link>
        )}
      </div>
    </article>
  );
}
