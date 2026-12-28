import { importSheet, type ImportColumn } from '../domain/package-import-template.js';
import { parseCell, parseMoney } from './package-import-cells.js';

const column = (sheet: Parameters<typeof importSheet>[0], key: string): ImportColumn =>
  importSheet(sheet).columns.find((item) => item.key === key)!;

describe('celdas del Excel de importación', () => {
  it('interpreta montos en USD escritos de varias formas', () => {
    expect(parseMoney(1048.5)).toBe('1048.5');
    expect(parseMoney(799)).toBe('799');
    expect(parseMoney('1.048,50')).toBe('1048.50');
    expect(parseMoney('1,048.50')).toBe('1048.50');
    expect(parseMoney('$1.048 USD')).toBe('1048');
    expect(parseMoney('342,5')).toBe('342.5');
    expect(parseMoney('-5')).toBeNull();
    expect(parseMoney('mil')).toBeNull();
  });

  it('interpreta fechas como texto o como número de serie de Excel', () => {
    const date = column('departures', 'departureDate');
    expect(parseCell(date, '2027-01-10')).toEqual({ ok: true, value: '2027-01-10' });
    expect(parseCell(date, '10-01-2027')).toEqual({ ok: true, value: '2027-01-10' });
    expect(parseCell(date, 46397)).toEqual({ ok: true, value: '2027-01-10' });
    expect(parseCell(date, '2027-02-30').ok).toBe(false);
  });

  it('interpreta horas y fecha con hora', () => {
    const time = column('itinerary', 'arrival');
    expect(parseCell(time, '7:30')).toEqual({ ok: true, value: '07:30' });
    expect(parseCell(time, 0.5)).toEqual({ ok: true, value: '12:00' });
    expect(parseCell(time, '25:00').ok).toBe(false);
    const dateTime = column('departures', 'saleClosesAt');
    expect(parseCell(dateTime, '2026-12-20 18:00')).toEqual({
      ok: true,
      value: '2026-12-20T18:00',
    });
    expect(parseCell(dateTime, 46397.75)).toEqual({ ok: true, value: '2027-01-10T18:00' });
  });

  it('interpreta Sí/No, opciones con alias y enteros; vacía es null', () => {
    const yesNo = column('cruises', 'tipsIncluded');
    expect(parseCell(yesNo, 'Sí')).toEqual({ ok: true, value: true });
    expect(parseCell(yesNo, 'no')).toEqual({ ok: true, value: false });
    expect(parseCell(yesNo, 'tal vez').ok).toBe(false);
    const type = column('itinerary', 'dayType');
    expect(parseCell(type, 'navegación')).toEqual({ ok: true, value: 'AT_SEA' });
    expect(parseCell(type, 'alta mar')).toEqual({ ok: true, value: 'AT_SEA' });
    expect(parseCell(type, 'otro').ok).toBe(false);
    const occupancy = column('fares', 'occupancy');
    expect(parseCell(occupancy, 'Doble')).toEqual({ ok: true, value: '2' });
    expect(parseCell(occupancy, 4)).toEqual({ ok: true, value: '4' });
    expect(parseCell(occupancy, 5).ok).toBe(false);
    const nights = column('cruises', 'nights');
    expect(parseCell(nights, 7)).toEqual({ ok: true, value: 7 });
    expect(parseCell(nights, 7.5).ok).toBe(false);
    expect(parseCell(nights, '  ')).toEqual({ ok: true, value: null });
  });
});
