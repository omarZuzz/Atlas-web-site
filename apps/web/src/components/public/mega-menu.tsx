'use client';

import type { PublicPackageFilters } from '@atlas/shared';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { contact, megaMenuCopy } from '@/data/public-layout';
import { formatMonth } from '@/lib/format';
import { mediaUrl } from '@/lib/media-url';
import { ArrowUpRightIcon, ChevronRightIcon } from './public-icons';

type Tab = keyof typeof megaMenuCopy.tabs;

interface Tile {
  key: string;
  label: string;
  href: string;
  count: number;
  image: { url: string; altText: string | null } | null;
}

const tilesOf = (tab: Tab, filters: PublicPackageFilters | null): Tile[] => {
  if (!filters) return [];
  if (tab === 'regions') {
    return filters.regions.map((region) => ({
      key: region.slug,
      label: region.name,
      href: `/buscar?region=${encodeURIComponent(region.slug)}`,
      count: region.packageCount,
      image: region.cover,
    }));
  }
  return filters.months.map((row) => ({
    key: row.month,
    label: formatMonth(row.month),
    href: `/buscar?month=${row.month}`,
    count: row.packageCount,
    image: null,
  }));
};

/**
 * Menú "Destinos" (frame "menu" del Figma). Las colecciones son las que hoy tienen datos (D-77):
 * regiones y meses con cruceros a la venta, más el buscador.
 */
export function MegaMenu({
  id,
  open,
  filters,
  onNavigate,
}: {
  id: string;
  open: boolean;
  filters: PublicPackageFilters | null;
  onNavigate: () => void;
}) {
  const [tab, setTab] = useState<Tab>('regions');
  const copy = megaMenuCopy.tabs[tab];
  const tiles = tilesOf(tab, filters);

  return (
    <div
      id={id}
      hidden={!open}
      className="absolute inset-x-0 top-full max-h-[calc(100dvh-146px)] overflow-y-auto bg-bg-soft text-navy shadow-panel"
    >
      <div className="site-container grid gap-8 py-9 lg:grid-cols-[333px_1fr] lg:gap-0">
        <aside className="lg:border-r lg:border-gray-200 lg:pr-7">
          <p className="mb-4 whitespace-nowrap px-4 font-slab text-lg uppercase tracking-[0.04em] text-navy/50 xl:text-xl">
            {megaMenuCopy.sidebarTitle}
          </p>
          <ul className="flex flex-col gap-3">
            {(Object.keys(megaMenuCopy.tabs) as Tab[]).map((key) => {
              const active = key === tab;
              return (
                <li key={key}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTab(key)}
                    className={`flex w-full items-center justify-between gap-3 rounded-menu-item px-[18px] text-left transition-colors ${active ? 'bg-navy py-[18px] text-white' : 'py-2.5 hover:bg-navy/5'}`}
                  >
                    <MenuItemText
                      title={megaMenuCopy.tabs[key].title}
                      description={megaMenuCopy.tabs[key].description}
                      active={active}
                    />
                    <ChevronRightIcon
                      className={`size-4 shrink-0 ${active ? 'text-white' : 'text-gray-400'}`}
                    />
                  </button>
                </li>
              );
            })}
            <li>
              <Link
                href={megaMenuCopy.searchTab.href}
                onClick={onNavigate}
                className="flex items-center justify-between gap-3 rounded-menu-item px-[18px] py-2.5 hover:bg-navy/5"
              >
                <MenuItemText
                  title={megaMenuCopy.searchTab.title}
                  description={megaMenuCopy.searchTab.description}
                  active={false}
                />
                <ChevronRightIcon className="size-4 shrink-0 text-gray-400" />
              </Link>
            </li>
          </ul>

          <div className="mt-5 rounded-menu-card bg-gold px-5 pb-4 pt-7">
            <p className="text-lg font-black">{megaMenuCopy.catalog.title}</p>
            <p className="mt-2 text-white">{megaMenuCopy.catalog.text}</p>
            <a
              href={contact.bookingUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-3.5 flex h-[37px] items-center justify-between rounded-lg bg-bg-soft px-4 text-sm text-gray-600"
            >
              <span className="optical-center">{megaMenuCopy.catalog.link}</span>
              <ArrowUpRightIcon className="size-5 text-navy" />
            </a>
          </div>
        </aside>

        <section aria-label={copy.heading} className="lg:pl-11">
          <h2 className="mb-7 mt-3.5 font-slab text-[26.8px]">{copy.heading}</h2>
          {tiles.length === 0 ? (
            <p className="text-gray-600">{megaMenuCopy.empty}</p>
          ) : (
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5 xl:gap-x-4 xl:gap-y-8">
              {tiles.map((tile) => (
                <li key={tile.key}>
                  <MenuTile tile={tile} onNavigate={onNavigate} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function MenuItemText({
  title,
  description,
  active,
}: {
  title: string;
  description: string;
  active: boolean;
}) {
  return (
    <span className="flex flex-col">
      <strong className="font-extrabold leading-7">{title}</strong>
      <small className={`text-sm font-bold ${active ? 'text-white/80' : 'text-gray-400'}`}>
        {description}
      </small>
    </span>
  );
}

function MenuTile({ tile, onNavigate }: { tile: Tile; onNavigate: () => void }) {
  const body = (
    <>
      {tile.image && (
        <Image
          src={mediaUrl(tile.image.url)}
          alt=""
          fill
          sizes="(min-width: 1280px) 200px, 45vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      )}
      <span className="relative z-10 mt-14 px-2 text-center font-condensed text-3xl leading-tight">
        {tile.label}
      </span>
      <span className="optical-center absolute bottom-3 left-1/2 z-10 flex h-[27px] -translate-x-1/2 items-center whitespace-nowrap rounded-menu-card bg-chip-dark px-2.5 text-sm font-bold">
        {megaMenuCopy.packageCount(tile.count)}
      </span>
    </>
  );
  const classes = `group relative flex h-[210px] flex-col items-center overflow-hidden rounded-tile text-white ${tile.image ? 'bg-navy before:absolute before:inset-0 before:z-[1] before:bg-gradient-to-b before:from-black/40 before:to-transparent before:to-60%' : 'bg-navy'}`;

  // Un mes sin cruceros se muestra, pero no lleva a una búsqueda vacía.
  if (tile.count === 0) {
    return (
      <div className={`${classes} opacity-50`} aria-disabled="true">
        {body}
      </div>
    );
  }
  return (
    <Link href={tile.href} onClick={onNavigate} className={classes}>
      {body}
    </Link>
  );
}
