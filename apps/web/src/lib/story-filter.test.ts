import type { PublicPackageCard, PublicPackageFilters } from '@atlas/shared';
import { describe, expect, it } from 'vitest';
import { cardsFor, regionTiles, searchHref, shortMonth } from './story-filter';

const card = (slug: string, region: string, dates: string[]): PublicPackageCard => ({
  slug,
  title: slug,
  summary: '',
  durationDays: 8,
  durationNights: 7,
  badges: [],
  minPriceUsd: '949.00',
  nextDepartureDate: dates[0] ?? null,
  departureDates: dates,
  cover: null,
  ship: { name: 'Resilient Lady' },
  cruiseType: 'MARITIME',
  cruiseLine: { id: 'virgin', name: 'Virgin Voyages', logo: null },
  region: { slug: region, name: region },
  ports: ['Miami'],
});

const regions: PublicPackageFilters['regions'] = [
  { slug: 'caribe', name: 'Caribe', packageCount: 2, cover: null },
  { slug: 'europa', name: 'Europa', packageCount: 1, cover: null },
  { slug: 'asia', name: 'Asia', packageCount: 0, cover: null },
];

const cards = [
  card('miami', 'caribe', ['2027-01-10', '2027-02-07']),
  card('meraviglia', 'caribe', ['2027-01-10']),
  card('fiordos', 'europa', ['2027-06-05']),
];

describe('cardsFor', () => {
  it('filtra por región y por mes de zarpe', () => {
    expect(cardsFor(cards, { region: 'caribe' }).map((c) => c.slug)).toEqual([
      'miami',
      'meraviglia',
    ]);
    expect(cardsFor(cards, { month: '2027-02' }).map((c) => c.slug)).toEqual(['miami']);
    expect(cardsFor(cards, { region: 'europa', month: '2027-01' })).toEqual([]);
  });

  it('sin filtros devuelve todas', () => {
    expect(cardsFor(cards, {})).toHaveLength(3);
  });
});

describe('regionTiles', () => {
  it('cuenta los cruceros de cada región y oculta las vacías', () => {
    expect(regionTiles(regions, cards, null).map((t) => [t.slug, t.count])).toEqual([
      ['caribe', 2],
      ['europa', 1],
    ]);
  });

  it('usa la portada del primer crucero de la selección que tenga una', () => {
    const cover = { url: '/miami.webp', altText: null, width: null, height: null };
    const withCover = [
      card('sin-foto', 'caribe', ['2027-01-10']),
      { ...card('miami', 'caribe', ['2027-01-10']), cover },
    ];
    expect(regionTiles(regions, withCover, null)[0]?.cover).toEqual(cover);
  });

  it('con un mes solo cuenta los que zarpan ese mes', () => {
    expect(regionTiles(regions, cards, '2027-06').map((t) => [t.slug, t.count])).toEqual([
      ['europa', 1],
    ]);
  });
});

describe('shortMonth y searchHref', () => {
  it('abrevia el mes', () => {
    expect(shortMonth('2027-01')).toBe('Ene.');
    expect(shortMonth('2026-12')).toBe('Dic.');
  });

  it('arma el enlace al buscador con los filtros elegidos', () => {
    expect(searchHref({ region: 'caribe', month: '2027-01' })).toBe(
      '/buscar?region=caribe&month=2027-01',
    );
    expect(searchHref({ region: 'caribe' })).toBe('/buscar?region=caribe');
    expect(searchHref({})).toBe('/buscar');
  });
});
