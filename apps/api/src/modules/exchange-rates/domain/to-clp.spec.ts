import { toClp } from '@atlas/shared';

/** HU-CRU-41: el cálculo vive en @atlas/shared para que la API y la web den lo mismo. */
describe('toClp (HU-CRU-41)', () => {
  const base = { rate: '950', spreadPct: 2 } as const;

  it('caso obligatorio: USD 799, dólar 950, margen 2 %, a mil → 775.000 (criterio 1)', () => {
    expect(toClp('799', { ...base, rounding: 'THOUSAND' })).toBe(775_000);
  });

  it('redondea siempre hacia arriba (D-26)', () => {
    // 799 × 950 × 1,02 = 774.231
    expect(toClp('799', { ...base, rounding: 'NONE' })).toBe(774_231);
    expect(toClp('799', { ...base, rounding: 'TEN_THOUSAND' })).toBe(780_000);
    // 1 × 950,0001 = 950,0001 → 951 sin redondeo de miles
    expect(toClp(1, { rate: '950.0001', spreadPct: 0, rounding: 'NONE' })).toBe(951);
  });

  it('no sube un valor exacto', () => {
    expect(toClp('1000', { rate: '950', spreadPct: 0, rounding: 'THOUSAND' })).toBe(950_000);
  });

  it('calcula con decimales exactos (sin errores de coma flotante)', () => {
    // 1.598,10 × 950,1234 × 1,025 = 1.556.352,1067… → 1.556.353
    expect(toClp('1598.10', { rate: '950.1234', spreadPct: '2.5', rounding: 'NONE' })).toBe(
      1_556_353,
    );
  });

  it('rechaza montos que no son decimales', () => {
    expect(() => toClp('1e3', { ...base, rounding: 'NONE' })).toThrow(RangeError);
    expect(() => toClp('-5', { ...base, rounding: 'NONE' })).toThrow(RangeError);
  });
});
