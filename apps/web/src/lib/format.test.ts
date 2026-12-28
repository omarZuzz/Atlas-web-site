import { describe, expect, it } from 'vitest';
import {
  formatClp,
  formatDate,
  formatDateTime,
  formatExchangeRate,
  formatMonth,
  formatShortDateTime,
  formatUsd,
} from './format';

describe('formatos de moneda', () => {
  it('USD y CLP con separador de miles chileno', () => {
    expect(formatUsd(1048)).toBe('$1.048 USD');
    expect(formatClp(775000)).toBe('$775.000 CLP');
    expect(formatExchangeRate('950.1200')).toBe('$950,12');
  });
});

describe('fechas en hora de Santiago', () => {
  // 02:30 UTC del 10/12 = 23:30 del 09/12 en Santiago (horario de verano, UTC-3).
  const iso = '2026-12-10T02:30:00.000Z';

  it('muestran la fecha local, no la de UTC', () => {
    expect(formatDateTime(iso)).toBe('09/12/2026 23:30');
    expect(formatShortDateTime(iso)).toBe('09/12 23:30');
    expect(formatDate(iso)).toBe('09/12/2026');
  });
});

describe('meses del sitio público', () => {
  it('nombre en español con mayúscula y año', () => {
    expect(formatMonth('2027-01')).toBe('Enero 2027');
    expect(formatMonth('2026-12')).toBe('Diciembre 2026');
  });
});
