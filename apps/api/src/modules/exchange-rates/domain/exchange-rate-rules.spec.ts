import { businessDay, isStale, parseExchangeRate } from './exchange-rate-rules.js';

describe('parseExchangeRate (HU-CRU-40 · criterio 3)', () => {
  it.each([
    [950.12, '950.1200'],
    ['950,12', '950.1200'],
    [' 1000 ', '1000.0000'],
    [500, '500.0000'],
    [2000, '2000.0000'],
  ])('acepta %p', (value, expected) => {
    expect(parseExchangeRate(value)).toEqual({ ok: true, rate: expected });
  });

  it.each([[499.99], [2000.01], [0]])('rechaza %p por estar fuera de rango', (value) => {
    const result = parseExchangeRate(value);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toContain('fuera de rango');
  });

  it.each([['NaN'], [null], [undefined], ['abc'], [{}], [-950]])(
    'rechaza %p por no ser numérico',
    (value) => {
      const result = parseExchangeRate(value);
      expect(result.ok).toBe(false);
      expect(!result.ok && result.error).toContain('no numérico');
    },
  );
});

describe('isStale (HU-CRU-40 · criterio 4)', () => {
  const now = new Date('2026-12-09T15:00:00Z');
  it('avisa con más de 24 horas o sin ningún valor válido', () => {
    expect(isStale(new Date('2026-12-08T14:59:00Z'), 24, now)).toBe(true);
    expect(isStale(new Date('2026-12-08T15:00:00Z'), 24, now)).toBe(false);
    expect(isStale(null, 24, now)).toBe(true);
  });
});

describe('businessDay', () => {
  it('usa el día de Santiago, no el de UTC', () => {
    // 02:00 UTC del 10 de diciembre = 23:00 del 9 en Santiago (verano, UTC-3).
    expect(businessDay(new Date('2026-12-10T02:00:00Z'))).toBe('2026-12-09');
    expect(businessDay(new Date('2026-12-10T03:30:00Z'))).toBe('2026-12-10');
  });
});
