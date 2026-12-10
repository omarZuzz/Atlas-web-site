import { describe, expect, it } from 'vitest';
import { catalogHref, parseCatalogQuery, toApiQuery } from './catalog-query';

describe('consulta de listados del panel', () => {
  it('lee la URL con valores por defecto seguros', () => {
    expect(parseCatalogQuery({})).toEqual({ page: 1, search: '', status: 'todos' });
    expect(parseCatalogQuery({ pagina: '3', q: ' caribe ', estado: 'inactivos' })).toEqual({
      page: 3,
      search: 'caribe',
      status: 'inactivos',
    });
    expect(parseCatalogQuery({ pagina: '-1', estado: 'borrador' })).toMatchObject({
      page: 1,
      status: 'todos',
    });
  });

  it('arma la consulta a la API y los enlaces', () => {
    const query = { page: 2, search: 'mar', status: 'activos' as const };
    expect(toApiQuery(query)).toBe('?page=2&pageSize=20&status=active&search=mar');
    expect(catalogHref('/admin/x', query)).toBe('/admin/x?q=mar&estado=activos&pagina=2');
    expect(catalogHref('/admin/x', { page: 1, search: '', status: 'todos' })).toBe('/admin/x');
  });
});
