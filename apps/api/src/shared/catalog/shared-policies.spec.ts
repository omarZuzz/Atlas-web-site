import {
  endOfBusinessDay,
  isBusinessDate,
  startOfBusinessDay,
  toBusinessDate,
  toSlug,
} from '@atlas/shared';

describe('toSlug', () => {
  it.each([
    ['Caribe', 'caribe'],
    ['Mediterráneo & Islas Griegas', 'mediterraneo-islas-griegas'],
    ['  Cyber Day 2027!  ', 'cyber-day-2027'],
    ['España y Portugal', 'espana-y-portugal'],
    ['---', ''],
  ])('%p → %p', (name, slug) => {
    expect(toSlug(name)).toBe(slug);
  });

  it('respeta el largo sin dejar un guion al final', () => {
    expect(toSlug('aaaa bbbb', 5)).toBe('aaaa');
  });
});

describe('fechas de negocio (America/Santiago)', () => {
  it('el día empieza a las 00:00 de Santiago, con y sin horario de verano', () => {
    expect(startOfBusinessDay('2027-01-10').toISOString()).toBe('2027-01-10T03:00:00.000Z');
    expect(startOfBusinessDay('2027-06-02').toISOString()).toBe('2027-06-02T04:00:00.000Z');
  });

  it('el fin es el último milisegundo del día y vuelve a la misma fecha', () => {
    const end = endOfBusinessDay('2027-06-04');
    expect(end.toISOString()).toBe('2027-06-05T03:59:59.999Z');
    expect(toBusinessDate(end)).toBe('2027-06-04');
    expect(toBusinessDate(startOfBusinessDay('2027-06-04'))).toBe('2027-06-04');
  });

  it('valida que la fecha exista', () => {
    expect(isBusinessDate('2027-02-28')).toBe(true);
    expect(isBusinessDate('2027-02-30')).toBe(false);
    expect(isBusinessDate('02-06-2027')).toBe(false);
  });
});
