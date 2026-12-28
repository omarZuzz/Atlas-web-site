import { describe, expect, it } from 'vitest';
import type { PackageDetail } from '@atlas/shared';
import { detail } from './package-detail.fixture';
import {
  duplicateDeparture,
  fareTotals,
  firstDepartureToKeep,
  fromImport,
  hasDepartureErrors,
  newFare,
  toDeparturesDraft,
  toDeparturesRequest,
  toFareRows,
  toFaresRequest,
  validateDepartures,
  validateFares,
  withDepartureDate,
} from './package-dates-state';

const TODAY = '2026-12-10';

const withDepartures: PackageDetail = {
  ...detail,
  dateMode: 'MULTIPLE',
  departures: [
    {
      id: 'd2',
      departureDate: '2027-02-10',
      returnDate: '2027-02-17',
      priceFromUsd: '899',
      taxesUsd: null,
      capacity: null,
      status: 'ACTIVE',
      saleClosesAt: null,
      hasFares: false,
    },
    {
      id: 'd1',
      departureDate: '2027-01-10',
      returnDate: '2027-01-17',
      priceFromUsd: '799.00',
      taxesUsd: '178',
      capacity: 20,
      status: 'SOLD_OUT',
      saleClosesAt: '2027-01-03T02:59:59.999Z',
      hasFares: true,
    },
  ],
};

describe('paso 2 · salidas (HU-CRU-11 y HU-CRU-12)', () => {
  it('lee las salidas y vuelve a armar la misma petición', () => {
    const draft = toDeparturesDraft(withDepartures);
    expect(draft.rows[1]).toMatchObject({ capacity: '20', saleClosesOn: '2027-01-02' });
    const request = toDeparturesRequest(draft, 'v1');
    // Con tarifas, el precio lo calcula la API.
    expect(request.departures[1]).toMatchObject({ id: 'd1', priceFromUsd: null, capacity: 20 });
    expect(request.departures[1]!.saleClosesAt).toBe('2027-01-03T02:59:59.999Z');
  });

  it('el regreso sigue a zarpe + noches; duplicar suma 7 días como salida nueva', () => {
    const [row] = toDeparturesDraft(withDepartures).rows;
    expect(withDepartureDate(row!, '2027-03-01', 7).returnDate).toBe('2027-03-08');
    const copy = duplicateDeparture(row!, 7);
    expect(copy).toMatchObject({
      id: null,
      departureDate: '2027-02-17',
      returnDate: '2027-02-24',
      priceFromUsd: '899',
    });
    expect(copy.key).not.toBe(row!.key);
  });

  it('con fecha única conserva la primera salida activa', () => {
    const rows = toDeparturesDraft(withDepartures).rows;
    expect(firstDepartureToKeep(rows)?.id).toBe('d2');
  });

  it('rechaza fechas repetidas, pasadas y regresos antes del zarpe; fecha única con dos salidas', () => {
    const draft = toDeparturesDraft(withDepartures);
    const rows = [
      ...draft.rows,
      { ...draft.rows[0]!, key: 'x', id: null },
      { ...draft.rows[0]!, key: 'y', id: null, departureDate: '2026-12-01' },
      {
        ...draft.rows[0]!,
        key: 'z',
        id: null,
        departureDate: '2027-05-01',
        returnDate: '2027-04-01',
      },
    ];
    const errors = validateDepartures(
      { ...draft, dateMode: 'SINGLE', rows },
      withDepartures.departures,
      TODAY,
    );
    expect(errors.single).toBe(true);
    expect(errors.rows).toEqual({ x: ['duplicate'], y: ['past'], z: ['returnBefore'] });
    expect(hasDepartureErrors(validateDepartures(draft, withDepartures.departures, TODAY))).toBe(
      false,
    );
  });

  it('una salida guardada que ya zarpó puede quedar igual', () => {
    const draft = toDeparturesDraft(withDepartures);
    expect(validateDepartures(draft, withDepartures.departures, '2027-01-20').rows).toEqual({});
  });

  it('agrega solo las filas válidas de la importación', () => {
    const rows = fromImport(
      [
        {
          line: 1,
          nights: 4,
          departureDate: '2027-01-15',
          port: 'Miami',
          priceFromUsd: '949',
          errors: [],
          warnings: [],
        },
        {
          line: 2,
          nights: 4,
          departureDate: null,
          port: 'Miami',
          priceFromUsd: '1019',
          errors: ['date'],
          warnings: [],
        },
      ],
      4,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      departureDate: '2027-01-15',
      returnDate: '2027-01-19',
      priceFromUsd: '949',
    });
  });
});

describe('paso 2 · tarifas (HU-CRU-13)', () => {
  const interior = {
    ...newFare(),
    cabinCategoryId: 'cabin-interior',
    programPriceUsd: '457',
    taxesUsd: '342',
  };

  it('calcula en vivo 457 + 342 = 799 por pasajero y 1.598 la cabina', () => {
    expect(fareTotals(interior)).toEqual({
      perPerson: '799.00',
      cabin: '1598.00',
      discountPct: null,
    });
    expect(fareTotals({ ...interior, previousPriceUsd: '914' })?.discountPct).toBe(50);
    expect(fareTotals({ ...interior, programPriceUsd: 'abc' })).toBeNull();
  });

  it('rechaza precio anterior ≤ programa, duplicadas y sin salida si hay tarifas por salida', () => {
    const rows = [
      { ...interior, key: 'a', previousPriceUsd: '457' },
      { ...interior, key: 'b', variantName: ' ' },
      { ...interior, key: 'c', cabinCategoryId: '' },
    ];
    expect(validateFares(rows, true)).toEqual({
      a: ['departure', 'previous'],
      b: ['departure', 'duplicate'],
      c: ['category', 'departure'],
    });
    expect(validateFares([interior], false)).toEqual({});
  });

  it('arma la petición con la variante por nombre y "todas las salidas" como null', () => {
    const request = toFaresRequest([{ ...interior, variantName: '  Solo crucero ' }], 'v1');
    expect(request.fares[0]).toMatchObject({
      variantName: 'Solo crucero',
      departureId: null,
      occupancy: 2,
      previousPriceUsd: null,
    });
  });

  it('lee las tarifas guardadas con el nombre de su variante', () => {
    const rows = toFareRows({
      ...detail,
      fareVariants: [{ id: 'v1', name: 'Solo crucero' }],
      fares: [
        {
          id: 'f1',
          departureId: null,
          cabinCategoryId: 'cabin-interior',
          variantId: 'v1',
          isGuaranteed: true,
          occupancy: 2,
          programPriceUsd: '457.00',
          taxesUsd: '342.00',
          totalPerPersonUsd: '799.00',
          totalCabinUsd: '1598.00',
          previousPriceUsd: null,
        },
      ],
    });
    expect(rows[0]).toMatchObject({ variantName: 'Solo crucero', departureId: '', occupancy: '2' });
  });
});
