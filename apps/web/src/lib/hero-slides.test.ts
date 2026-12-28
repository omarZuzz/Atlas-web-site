import { describe, expect, it } from 'vitest';
import { heroSlides } from '@/data/hero-slides';
import { heroSlideHref, wrapIndex } from './hero-slides';

describe('heroSlideHref', () => {
  it('un crucero lleva a su ficha', () => {
    expect(heroSlideHref({ kind: 'package', slug: 'caribe-miami-florida-2027' })).toBe(
      '/cruceros/caribe-miami-florida-2027',
    );
  });

  it('una colección lleva al buscador con sus filtros', () => {
    expect(heroSlideHref({ kind: 'search', region: 'caribe' })).toBe('/buscar?region=caribe');
    expect(heroSlideHref({ kind: 'search', cruiseLine: 'msc', month: '2027-01' })).toBe(
      '/buscar?month=2027-01&cruiseLine=msc',
    );
    expect(heroSlideHref({ kind: 'search' })).toBe('/buscar');
  });
});

describe('wrapIndex', () => {
  it('da la vuelta en los extremos', () => {
    expect(wrapIndex(3, 3)).toBe(0);
    expect(wrapIndex(-1, 3)).toBe(2);
    expect(wrapIndex(1, 3)).toBe(1);
    expect(wrapIndex(0, 0)).toBe(0);
  });
});

describe('heroSlides', () => {
  it('cada banner tiene un id único y un mes válido si lo usa', () => {
    const ids = heroSlides.map((slide) => slide.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const { cta } of heroSlides) {
      if (cta.link.kind === 'search' && cta.link.month) {
        expect(cta.link.month).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/);
      }
    }
  });
});
