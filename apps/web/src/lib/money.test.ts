import { describe, expect, it } from 'vitest';
import type { CurrentExchangeRate } from '@atlas/shared';
import { clpFor } from './money';

const current: CurrentExchangeRate = {
  rate: '950.0000',
  spreadPct: 2,
  rounding: 'THOUSAND',
  referenceAt: '2026-12-09T03:00:00.000Z',
  source: 'mindicador.cl',
  isManual: false,
};

describe('clpFor (HU-CRU-14)', () => {
  it('convierte con el margen y el redondeo vigentes', () => {
    expect(clpFor('799.00', current)).toBe(775_000);
    expect(clpFor(799, { ...current, rounding: 'NONE' })).toBe(774_231);
  });

  it('sin tipo de cambio válido no hay CLP (criterio 3)', () => {
    expect(clpFor(799, null)).toBeNull();
  });

  it('un monto inválido no rompe la pantalla', () => {
    expect(clpFor('-5', current)).toBeNull();
  });
});
