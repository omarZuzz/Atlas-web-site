import {
  defaultReturnDate,
  fareKey,
  parseDepartureImport,
  parseImportDate,
  parseImportPrice,
} from '@atlas/shared';
import { addUsd, computePricing, timesUsd } from './package-pricing';

const TODAY = '2026-12-10';

describe('precio "desde" del paquete (HU-CRU-12 · criterio 4, HU-CRU-13 · criterio 2)', () => {
  const departure = (id: string, departureDate: string, priceFromUsd: string | null) => ({
    id,
    departureDate,
    status: 'ACTIVE' as const,
    priceFromUsd,
  });

  it('MSC Meraviglia: la tarifa Interior 457 + 342 deja la salida y el paquete desde 799', () => {
    const pricing = computePricing(
      [departure('d1', '2027-01-10', null)],
      [
        { departureId: null, programPriceUsd: '457', taxesUsd: '342' },
        { departureId: null, programPriceUsd: '689', taxesUsd: '342' },
      ],
      TODAY,
    );
    expect(pricing.departurePrices.get('d1')).toBe('799.00');
    expect(pricing.minPriceUsd).toBe('799.00');
    expect(pricing.nextDepartureDate).toBe('2027-01-10');
  });

  it('sin tarifas usa el precio de la salida; las agotadas y las ya zarpadas no cuentan', () => {
    const pricing = computePricing(
      [
        { ...departure('d1', '2027-01-15', '949'), status: 'SOLD_OUT' },
        departure('d2', '2027-02-15', '1019'),
        departure('d3', '2026-11-15', '500'),
        departure('d4', '2027-03-15', null),
      ],
      [],
      TODAY,
    );
    expect(pricing.departurePrices.size).toBe(0);
    expect(pricing.minPriceUsd).toBe('1019.00');
    expect(pricing.nextDepartureDate).toBe('2027-02-15');
  });

  it('las tarifas de una salida solo cuentan para esa salida', () => {
    const pricing = computePricing(
      [departure('d1', '2027-01-15', null), departure('d2', '2027-02-15', null)],
      [
        { departureId: 'd1', programPriceUsd: '500', taxesUsd: '300' },
        { departureId: 'd2', programPriceUsd: '450.50', taxesUsd: '299.49' },
      ],
      TODAY,
    );
    expect(pricing.departurePrices.get('d1')).toBe('800.00');
    expect(pricing.departurePrices.get('d2')).toBe('749.99');
    expect(pricing.minPriceUsd).toBe('749.99');
  });

  it('sin salidas activas no hay precio ni próxima salida', () => {
    expect(computePricing([], [], TODAY)).toMatchObject({
      minPriceUsd: null,
      nextDepartureDate: null,
    });
  });

  it('suma y multiplica montos sin perder centavos', () => {
    expect(addUsd('0.10', '0.20')).toBe('0.30');
    expect(timesUsd('799.00', 2)).toBe('1598.00');
    expect(timesUsd('333.33', 3)).toBe('999.99');
  });
});

describe('importación de salidas (HU-CRU-12 · criterio 2)', () => {
  const options = { today: TODAY, packageNights: 4, packagePort: 'Miami' };

  it('lee fechas en formato chileno o ISO y precios con separador de miles', () => {
    expect(parseImportDate('15/01/2027')).toBe('2027-01-15');
    expect(parseImportDate('2027-1-5')).toBe('2027-01-05');
    expect(parseImportDate('31/02/2027')).toBeNull();
    expect(parseImportPrice('$1.673')).toBe('1673');
    expect(parseImportPrice('949 USD')).toBe('949');
    expect(parseImportPrice('1,673.50')).toBe('1673.50');
    expect(parseImportPrice('1.673,5')).toBe('1673.5');
    expect(parseImportPrice('949.5')).toBe('949.5');
    expect(parseImportPrice('gratis')).toBeNull();
  });

  it('omite la fila de títulos y acepta tabla pegada (tabuladores) o CSV con punto y coma', () => {
    const rows = parseDepartureImport(
      'Noches\tFecha\tPuerto\tPrecio\n4\t15/01/2027\tMiami\t$949\n\n4;15/02/2027;Miami;$1.019',
      options,
    );
    expect(rows).toEqual([
      expect.objectContaining({
        line: 2,
        departureDate: '2027-01-15',
        priceFromUsd: '949',
        errors: [],
      }),
      expect.objectContaining({
        line: 4,
        departureDate: '2027-02-15',
        priceFromUsd: '1019',
        errors: [],
      }),
    ]);
  });

  it('marca los errores por fila y avisa si las noches o el puerto no coinciden', () => {
    const rows = parseDepartureImport(
      [
        '4,15/01/2027,Miami,949',
        '4,15/01/2027,Miami,999',
        '4,15/01/2025,Miami,949',
        '5,15/03/2027,Fort Lauderdale,949',
        'x,fecha,Miami,precio',
        '4,15/04/2027',
      ].join('\n'),
      { ...options, existingDates: [] },
    );
    expect(rows.map((row) => row.errors)).toEqual([
      [],
      ['duplicate'],
      ['past'],
      [],
      ['nights', 'date', 'price'],
      ['columns'],
    ]);
    expect(rows[3]!.warnings).toEqual(['nightsMismatch', 'portMismatch']);
  });

  it('rechaza una fecha que ya está en la tabla de salidas', () => {
    const [row] = parseDepartureImport('4,15/01/2027,Miami,949', {
      ...options,
      existingDates: ['2027-01-15'],
    });
    expect(row!.errors).toEqual(['duplicate']);
  });

  it('propone el regreso con las noches y detecta tarifas duplicadas sin distinguir mayúsculas', () => {
    expect(defaultReturnDate('2027-01-10', 7)).toBe('2027-01-17');
    expect(defaultReturnDate('2027-12-29', 4)).toBe('2028-01-02');
    const base = { cabinCategoryId: 'c1', departureId: null };
    expect(fareKey({ ...base, variantName: 'Solo crucero' })).toBe(
      fareKey({ ...base, variantName: 'solo crucero' }),
    );
    expect(fareKey({ ...base, variantName: null })).not.toBe(
      fareKey({ ...base, variantName: 'Solo crucero' }),
    );
  });
});
