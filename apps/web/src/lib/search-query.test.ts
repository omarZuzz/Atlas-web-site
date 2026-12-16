import { describe, expect, it } from 'vitest';
import {
  SEARCH_PAGE_SIZE,
  clearFilters,
  hasFilters,
  pageItems,
  parseSearchParams,
  searchPageHref,
  toListQuery,
} from './search-query';

describe('parseSearchParams', () => {
  it('sin parámetros usa los valores por defecto', () => {
    expect(parseSearchParams({})).toEqual({
      region: null,
      month: null,
      cruiseLine: null,
      cruiseType: null,
      sort: 'next-departure',
      page: 1,
    });
  });

  it('lee los filtros de la URL', () => {
    expect(
      parseSearchParams({
        region: 'caribe',
        month: '2027-01',
        cruiseLine: 'msc',
        cruiseType: 'RIVER',
        sort: 'price-asc',
        page: '2',
      }),
    ).toEqual({
      region: 'caribe',
      month: '2027-01',
      cruiseLine: 'msc',
      cruiseType: 'RIVER',
      sort: 'price-asc',
      page: 2,
    });
  });

  it('ignora lo que la API rechazaría', () => {
    const filters = parseSearchParams({
      month: '2027-13',
      sort: 'barato',
      page: '-1',
      region: ' ',
      cruiseType: 'LAKE',
    });
    expect(filters).toMatchObject({
      region: null,
      month: null,
      cruiseType: null,
      sort: 'next-departure',
      page: 1,
    });
    expect(parseSearchParams({ page: '1.5' }).page).toBe(1);
  });

  it('con un parámetro repetido toma el primero', () => {
    expect(parseSearchParams({ region: ['caribe', 'europa'] }).region).toBe('caribe');
  });
});

describe('toListQuery', () => {
  it('envía la naviera como cruiseLineId y omite los filtros vacíos', () => {
    expect(toListQuery(parseSearchParams({ cruiseLine: 'msc', page: '3' }))).toEqual({
      page: 3,
      pageSize: SEARCH_PAGE_SIZE,
      sort: 'next-departure',
      cruiseLineId: 'msc',
    });
  });

  it('envía el tipo de crucero (D-86)', () => {
    expect(toListQuery(parseSearchParams({ cruiseType: 'RIVER' }))).toMatchObject({
      cruiseType: 'RIVER',
    });
  });
});

describe('searchPageHref', () => {
  it('omite el orden y la página por defecto', () => {
    expect(searchPageHref(parseSearchParams({}))).toBe('/buscar');
    expect(searchPageHref(parseSearchParams({ region: 'caribe', sort: 'price-asc' }), 2)).toBe(
      '/buscar?region=caribe&sort=price-asc&page=2',
    );
    expect(searchPageHref(parseSearchParams({ cruiseType: 'MARITIME' }))).toBe(
      '/buscar?cruiseType=MARITIME',
    );
  });
});

describe('hasFilters', () => {
  it('el orden no cuenta como filtro', () => {
    expect(hasFilters(parseSearchParams({ sort: 'price-asc' }))).toBe(false);
    expect(hasFilters(parseSearchParams({ month: '2027-01' }))).toBe(true);
    expect(hasFilters(parseSearchParams({ cruiseType: 'RIVER' }))).toBe(true);
  });
});

describe('clearFilters', () => {
  it('quita los filtros, conserva el orden y vuelve a la página 1', () => {
    const filters = parseSearchParams({
      region: 'caribe',
      month: '2027-01',
      cruiseLine: 'msc',
      cruiseType: 'RIVER',
      sort: 'price-asc',
      page: '3',
    });
    expect(clearFilters(filters)).toEqual({
      region: null,
      month: null,
      cruiseLine: null,
      cruiseType: null,
      sort: 'price-asc',
      page: 1,
    });
  });
});

describe('pageItems', () => {
  it('con pocas páginas las muestra todas', () => {
    expect(pageItems(1, 1)).toEqual([1]);
    expect(pageItems(2, 3)).toEqual([1, 2, 3]);
  });

  it('marca los saltos con null', () => {
    expect(pageItems(5, 10)).toEqual([1, null, 4, 5, 6, null, 10]);
    expect(pageItems(1, 10)).toEqual([1, 2, null, 10]);
  });
});
