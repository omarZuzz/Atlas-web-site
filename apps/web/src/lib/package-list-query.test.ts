import { describe, expect, it } from 'vitest';
import {
  packageListHref,
  parsePackageListQuery,
  toPackageListApiQuery,
} from './package-list-query';

describe('Filtros del listado de paquetes en la URL (HU-CRU-24 · criterio 5)', () => {
  it('lee los filtros en español y los envía a la API', () => {
    const query = parsePackageListQuery({
      pestana: 'publicados',
      q: ' Caribe ',
      naviera: 'line1',
      barco: 'ship1',
      region: 'reg1',
      vigencia: 'vencen-pronto',
      desde: '2026-01-01',
      hasta: '2026-12-31',
      pagina: '2',
    });
    expect(toPackageListApiQuery(query)).toBe(
      '?page=2&pageSize=20&tab=PUBLISHED&search=Caribe&cruiseLineId=line1&shipId=ship1&regionId=reg1&validity=EXPIRING&createdFrom=2026-01-01&createdTo=2026-12-31',
    );
  });

  it('descarta valores no válidos y el barco sin naviera', () => {
    const query = parsePackageListQuery({
      pestana: 'pendientes',
      barco: 'ship1',
      vigencia: 'otra',
      desde: '01-01-2026',
      pagina: '-3',
      region: 'a b',
    });
    expect(query).toMatchObject({
      tab: 'todos',
      shipId: '',
      validity: '',
      createdFrom: '',
      page: 1,
      regionId: '',
    });
    expect(toPackageListApiQuery(query)).toBe('?page=1&pageSize=20&tab=ALL');
  });

  it('el enlace conserva los filtros y omite los valores por defecto', () => {
    const query = parsePackageListQuery({ q: 'MSC', vigencia: 'vencidos', pagina: '3' });
    expect(packageListHref('/admin/paquetes', query)).toBe(
      '/admin/paquetes?q=MSC&vigencia=vencidos&pagina=3',
    );
    expect(packageListHref('/admin/paquetes', parsePackageListQuery({}))).toBe('/admin/paquetes');
  });
});
