import { describe, expect, it } from 'vitest';
import { bookableCabins, maxMinors } from '@atlas/shared';
import {
  bookingListHref,
  parseBookingListQuery,
  toBookingListApiQuery,
  whatsappHref,
} from './booking-request-query';

describe('bandeja de pre-reservas (D-93)', () => {
  it('lee la pestaña, la búsqueda y la página desde la URL', () => {
    expect(parseBookingListQuery({ estado: 'contactadas', buscar: ' ana ', pagina: '2' })).toEqual({
      tab: 'CONTACTED',
      search: 'ana',
      page: 2,
    });
    expect(parseBookingListQuery({ estado: 'otra', pagina: '-1' })).toEqual({
      tab: 'ALL',
      search: '',
      page: 1,
    });
  });

  it('arma los enlaces y la consulta a la API', () => {
    const query = { tab: 'NEW' as const, search: 'ana', page: 1 };
    expect(bookingListHref('/admin/pre-reservas', query)).toBe(
      '/admin/pre-reservas?estado=nuevas&buscar=ana',
    );
    expect(bookingListHref('/admin/pre-reservas', { tab: 'ALL', search: '', page: 1 })).toBe(
      '/admin/pre-reservas',
    );
    expect(toBookingListApiQuery(query, 20)).toBe('?page=1&pageSize=20&status=NEW&search=ana');
  });

  it('WhatsApp usa solo los dígitos', () => {
    expect(whatsappHref('+56 9 1234 5678')).toBe('https://wa.me/56912345678');
    expect(whatsappHref('123')).toBeNull();
  });
});

describe('formulario de pre-reserva (D-93)', () => {
  it('solo ofrece las cabinas con tarifa en la salida o comunes a todas', () => {
    const cabins = [{ id: 'interior' }, { id: 'balcon' }, { id: 'suite' }];
    const fares = [
      { departureId: 'd1', cabinCategoryId: 'interior' },
      { departureId: 'd2', cabinCategoryId: 'balcon' },
      { departureId: null, cabinCategoryId: 'suite' },
    ];
    expect(bookableCabins(cabins, fares, 'd1').map((cabin) => cabin.id)).toEqual([
      'interior',
      'suite',
    ]);
  });

  it('máximo 4 pasajeros: los menores dependen de los adultos', () => {
    expect(maxMinors(1)).toBe(3);
    expect(maxMinors(2)).toBe(2);
    expect(maxMinors(4)).toBe(0);
  });
});
