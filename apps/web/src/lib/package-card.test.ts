import type { PublicPackageCard } from '@atlas/shared';
import { describe, expect, it } from 'vitest';
import { optionsFrom, priceLabel, routeLabel } from './package-card';

const card = (slug: string, region: { slug: string; name: string }): PublicPackageCard => ({
  slug,
  title: slug,
  summary: '',
  durationDays: 8,
  durationNights: 7,
  badges: [],
  minPriceUsd: '949.00',
  nextDepartureDate: '2027-01-10',
  departureDates: ['2027-01-10'],
  cover: null,
  ship: { name: 'MSC Meraviglia' },
  cruiseType: 'MARITIME',
  cruiseLine: { id: 'msc', name: 'MSC Cruceros', logo: null },
  region,
  ports: ['Miami'],
});

describe('routeLabel', () => {
  it('une los puertos con comas y "&" antes del último', () => {
    expect(routeLabel(['Miami', 'Bimini', 'Cozumel'])).toBe('Miami, Bimini & Cozumel');
    expect(routeLabel(['Miami', 'Nassau'])).toBe('Miami & Nassau');
  });

  it('con un puerto o ninguno devuelve ese puerto o vacío', () => {
    expect(routeLabel(['Miami'])).toBe('Miami');
    expect(routeLabel([])).toBe('');
  });
});

describe('priceLabel', () => {
  it('formatea el USD de la API', () => {
    expect(priceLabel('1048.00')).toBe('$1.048 USD');
  });

  it('sin precio devuelve null', () => {
    expect(priceLabel(null)).toBeNull();
    expect(priceLabel('no')).toBeNull();
  });
});

describe('optionsFrom', () => {
  it('saca las opciones sin repetir, en el orden de las tarjetas', () => {
    const caribe = { slug: 'caribe', name: 'Caribe' };
    const europa = { slug: 'europa', name: 'Europa' };
    const cards = [card('a', caribe), card('b', europa), card('c', caribe)];
    expect(optionsFrom(cards, (c) => ({ value: c.region.slug, label: c.region.name }))).toEqual([
      { value: 'caribe', label: 'Caribe' },
      { value: 'europa', label: 'Europa' },
    ]);
  });
});
