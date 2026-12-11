import { minUsd } from './package-pricing.js';
import {
  hasDateIn,
  monthRange,
  routePortIds,
  upcomingMonths,
  type PublicPackageSummary,
} from './public-package.js';

describe('Sitio público (D-77) · reglas', () => {
  describe('monthRange', () => {
    it('un mes futuro va del día 1 al día 1 del mes siguiente', () => {
      expect(monthRange('2027-01', '2026-12-11')).toEqual({ from: '2027-01-01', to: '2027-02-01' });
    });

    it('el mes en curso empieza hoy (las salidas que zarparon no cuentan)', () => {
      expect(monthRange('2026-12', '2026-12-11')).toEqual({ from: '2026-12-11', to: '2027-01-01' });
    });

    it('diciembre cierra en enero del año siguiente', () => {
      expect(monthRange('2027-12', '2026-12-11').to).toBe('2028-01-01');
    });
  });

  it('upcomingMonths da los 12 meses desde el actual, cruzando el año', () => {
    const months = upcomingMonths('2026-12-11', 12);
    expect(months).toHaveLength(12);
    expect(months[0]).toBe('2026-12');
    expect(months[1]).toBe('2027-01');
    expect(months[11]).toBe('2027-11');
  });

  it('hasDateIn incluye el inicio y excluye el fin', () => {
    const range = { from: '2027-01-01', to: '2027-02-01' };
    expect(hasDateIn(['2027-01-01'], range)).toBe(true);
    expect(hasDateIn(['2027-02-01'], range)).toBe(false);
    expect(hasDateIn([], range)).toBe(false);
  });

  it('routePortIds empieza por el puerto de salida y no repite', () => {
    const summary = {
      departurePortId: 'miami',
      itineraryPortIds: ['miami', 'nassau', 'cococay', 'miami'],
    } as PublicPackageSummary;
    expect(routePortIds(summary)).toEqual(['miami', 'nassau', 'cococay']);
  });

  it('minUsd compara montos exactos y trata null como "sin precio"', () => {
    expect(minUsd('949.00', '799.00')).toBe('799.00');
    expect(minUsd('1673.00', '949.00')).toBe('949.00');
    expect(minUsd('99.99', '100.00')).toBe('99.99');
    expect(minUsd(null, '949.00')).toBe('949.00');
    expect(minUsd('949.00', null)).toBe('949.00');
    expect(minUsd(null, null)).toBeNull();
  });
});
