import { describe, expect, it } from 'vitest';
import { formatUsd } from './format';
import {
  addDays,
  arrivesNextDay,
  discountPercent,
  faresFor,
  formatShortDate,
  groupItineraryDays,
  hotelStayLabel,
  itineraryDate,
  penaltyLabel,
  staysFor,
} from './cruise-detail';

const fare = (departureId: string | null, programPriceUsd = '457.00') => ({
  departureId,
  cabinCategoryId: 'interior',
  variantId: null,
  isGuaranteed: true,
  occupancy: 2,
  programPriceUsd,
  taxesUsd: '342.00',
  totalPerPersonUsd: '799.00',
  totalCabinUsd: '1598.00',
  previousPriceUsd: null,
});

describe('fechas del itinerario', () => {
  it('el día 1 es el zarpe, con día de la semana (MSC: domingo 10/01/2027)', () => {
    expect(itineraryDate('2027-01-10', 1)).toBe('domingo 10/01/2027');
    expect(itineraryDate('2027-01-10', 3)).toBe('martes 12/01/2027');
  });

  it('suma días cruzando meses y años', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
  });

  it('formatea la salida corta', () => {
    expect(formatShortDate('2027-01-10')).toBe('10 ene 2027');
  });
});

describe('itinerario horizontal', () => {
  const day = (dayNumber: number, port: string | null) => ({
    dayNumber,
    dayType: port ? ('PORT' as const) : ('AT_SEA' as const),
    port: port ? { name: port, countryCode: 'FR' } : null,
    arrivalTime: null,
    departureTime: null,
    note: null,
    image: null,
    description: null,
  });

  it('agrupa los días seguidos en el mismo puerto o en navegación', () => {
    const stops = groupItineraryDays([
      day(1, 'Arles'),
      day(2, 'Arles'),
      day(3, 'Aviñón'),
      day(4, null),
      day(5, null),
      day(6, 'Arles'),
    ]);
    expect(stops.map((s) => [s.firstDay, s.lastDay])).toEqual([
      [1, 2],
      [3, 3],
      [4, 5],
      [6, 6],
    ]);
  });

  it('sin días no hay pestañas', () => {
    expect(groupItineraryDays([])).toEqual([]);
  });
});

describe('vuelos', () => {
  it('marca +1 día si la llegada es antes que la hora de salida (SCL 23:00 → MIA 07:40)', () => {
    expect(arrivesNextDay({ departsAtLocal: '2027-04-28T23:00', arrivalTime: '07:40' })).toBe(true);
    expect(arrivesNextDay({ departsAtLocal: '2027-04-28T08:00', arrivalTime: '16:10' })).toBe(
      false,
    );
    expect(arrivesNextDay({ departsAtLocal: '2027-04-28T08:00', arrivalTime: null })).toBe(false);
  });
});

describe('hotel', () => {
  it('describe la estadía como en la ficha MSC', () => {
    expect(
      hotelStayLabel({
        departureId: null,
        timing: 'PRE_CRUISE',
        hotelName: 'Doral Inn & Suites Miami Airport West',
        city: null,
        checkInDate: '2027-01-09',
        checkOutDate: '2027-01-10',
        boardBasis: null,
      }),
    ).toBe(
      '1 noche pre-crucero en el Doral Inn & Suites Miami Airport West, del 09 al 10 de enero',
    );
  });

  it('con meses distintos y varias noches', () => {
    expect(
      hotelStayLabel({
        departureId: null,
        timing: 'POST_CRUISE',
        hotelName: 'Hotel Centro',
        city: 'Miami',
        checkInDate: '2027-01-30',
        checkOutDate: '2027-02-01',
        boardBasis: null,
      }),
    ).toBe('2 noches post-crucero en el Hotel Centro, Miami, del 30 de enero al 01 de febrero');
  });

  it('las estadías sin salida valen para todas', () => {
    const stays = [
      { departureId: null, hotelName: 'A' },
      { departureId: 'd1', hotelName: 'B' },
      { departureId: 'd2', hotelName: 'C' },
    ].map((s) => ({
      ...s,
      timing: 'PRE_CRUISE' as const,
      city: null,
      checkInDate: '2027-01-09',
      checkOutDate: '2027-01-10',
      boardBasis: null,
    }));
    expect(staysFor(stays, 'd1').map((s) => s.hotelName)).toEqual(['A', 'B']);
  });
});

describe('tarifas', () => {
  it('calcula el % de descuento del precio anterior', () => {
    expect(discountPercent('1310.00', '1048.00')).toBe(20);
    expect(discountPercent(null, '1048.00')).toBeNull();
    expect(discountPercent('1000.00', '1048.00')).toBeNull();
  });

  it('con tarifas por salida usa las de la salida elegida; si no, las comunes', () => {
    const fares = [fare(null), fare('d1', '500.00'), fare('d2', '600.00')];
    expect(faresFor({ faresByDeparture: true, fares }, 'd2').map((f) => f.programPriceUsd)).toEqual(
      ['600.00'],
    );
    expect(faresFor({ faresByDeparture: false, fares }, 'd2').map((f) => f.departureId)).toEqual([
      null,
    ]);
  });
});

describe('cancelación', () => {
  it('describe la penalidad (ejemplo MSC)', () => {
    expect(
      penaltyLabel({ penaltyType: 'FIXED_USD_PER_PASSENGER', penaltyValue: '50.00' }, formatUsd),
    ).toBe('$50 USD por pasajero');
    expect(
      penaltyLabel({ penaltyType: 'PERCENT_OF_TOTAL', penaltyValue: '25.00' }, formatUsd),
    ).toBe('25 % del total');
  });
});
