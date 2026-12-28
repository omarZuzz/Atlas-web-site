import { describe, expect, it } from 'vitest';
import type { PackageDetail } from '@atlas/shared';
import { detail } from './package-detail.fixture';
import {
  appendDay,
  emptyHotel,
  generateItinerary,
  hasItineraryErrors,
  hasTravelErrors,
  preCruiseWarnings,
  sameItinerary,
  toItineraryRequest,
  toItineraryRows,
  toTravelDraft,
  toTravelRequest,
  validateItinerary,
  validateTravel,
  withDayType,
} from './package-travel-state';

const miami = { id: 'port-1', name: 'Miami', countryCode: 'US' };
const departure: PackageDetail['departures'][number] = {
  id: 'dep-1',
  departureDate: '2027-01-10',
  returnDate: '2027-01-17',
  priceFromUsd: null,
  taxesUsd: null,
  capacity: null,
  status: 'ACTIVE',
  saleClosesAt: null,
  hasFares: false,
};

describe('Paso 3 · itinerario', () => {
  it('genera un día por fecha: 10/01 a 17/01 son 8 días, el primero en el puerto de salida', () => {
    const result = generateItinerary([], '2027-01-10', '2027-01-17', miami);
    expect(result?.rows).toHaveLength(8);
    expect(result?.removed).toBe(0);
    expect(result?.rows[0]).toMatchObject({ dayType: 'PORT', port: miami });
    expect(result?.rows.slice(1).every((row) => row.dayType === 'AT_SEA')).toBe(true);
  });

  it('al regenerar conserva los días cargados y cuenta los que sobran', () => {
    const eight = generateItinerary([], '2027-01-10', '2027-01-17', miami)!.rows;
    const edited = eight.map((row, i) => (i === 1 ? { ...row, note: 'Navegación' } : row));
    const shorter = generateItinerary(edited, '2027-01-10', '2027-01-15', miami)!;
    expect(shorter.rows).toHaveLength(6);
    expect(shorter.removed).toBe(2);
    expect(shorter.rows[1]?.note).toBe('Navegación');
    expect(generateItinerary(edited, '2027-01-17', '2027-01-10', miami)).toBeNull();
  });

  it('la navegación borra puerto, horas y foto', () => {
    const [first] = appendDay([], miami);
    const sea = withDayType({ ...first!, arrivalTime: '08:00', departureTime: '17:00' }, 'AT_SEA');
    expect(sea).toMatchObject({ port: null, arrivalTime: '', departureTime: '', image: null });
  });

  it('valida con las mismas reglas que la API', () => {
    const rows = generateItinerary([], '2027-01-10', '2027-01-12', miami)!.rows;
    const bad = [
      { ...rows[0]!, arrivalTime: '07:00', departureTime: '06:00' },
      withDayType(rows[1]!, 'PORT'),
      { ...withDayType(rows[2]!, 'PORT'), port: miami, departureTime: '17:00' },
    ];
    const errors = validateItinerary(bad);
    expect(errors.rows[bad[0]!.key]).toEqual(['order', 'firstArrival']);
    expect(errors.rows[bad[1]!.key]).toEqual(['port']);
    expect(errors.rows[bad[2]!.key]).toEqual(['lastDeparture']);
    const good = [
      { ...rows[0]!, departureTime: '17:00' },
      rows[1]!,
      { ...withDayType(rows[2]!, 'PORT'), port: miami, arrivalTime: '06:00' },
    ];
    expect(hasItineraryErrors(validateItinerary(good))).toBe(false);
    expect(toItineraryRequest(good, 'v1').days).toEqual([
      expect.objectContaining({ dayType: 'PORT', portId: 'port-1', departureTime: '17:00' }),
      expect.objectContaining({ dayType: 'AT_SEA', portId: null, arrivalTime: null }),
      expect.objectContaining({ dayType: 'PORT', arrivalTime: '06:00', departureTime: null }),
    ]);
  });

  it('lee los días guardados y detecta cambios', () => {
    const saved: PackageDetail = {
      ...detail,
      itineraryDays: [
        {
          dayType: 'PORT',
          port: miami,
          arrivalTime: null,
          departureTime: '17:00',
          note: null,
          image: null,
          descriptionOverride: null,
        },
      ],
    };
    const rows = toItineraryRows(saved);
    expect(rows[0]).toMatchObject({ departureTime: '17:00', arrivalTime: '', note: '' });
    expect(sameItinerary(rows, toItineraryRows(saved))).toBe(true);
    expect(sameItinerary(rows, [{ ...rows[0]!, note: 'x' }])).toBe(false);
  });
});

describe('Paso 4 · vuelos, hotel y traslados', () => {
  const withTravel: PackageDetail = {
    ...detail,
    departures: [departure],
    includesFlights: true,
    flights: [
      {
        segmentType: 'OUTBOUND',
        airlineName: 'LATAM',
        departsAtLocal: '2027-01-09T23:40',
        arrivalTime: '06:10',
      },
    ],
  };

  it('separa la fecha y la hora del vuelo y las vuelve a unir', () => {
    const draft = toTravelDraft(withTravel);
    expect(draft.flights.OUTBOUND).toEqual({
      airlineName: 'LATAM',
      date: '2027-01-09',
      time: '23:40',
      arrivalTime: '06:10',
    });
    const request = toTravelRequest(draft, 'v1');
    expect(request.flights).toEqual([
      {
        segmentType: 'OUTBOUND',
        airlineName: 'LATAM',
        departsAtLocal: '2027-01-09T23:40',
        arrivalTime: '06:10',
      },
    ]);
  });

  it('sin "Incluye vuelo" no envía tramos ni los valida', () => {
    const draft = { ...toTravelDraft(withTravel), includesFlights: false };
    draft.flights.RETURN = { airlineName: 'x', date: '', time: '', arrivalTime: '' };
    expect(hasTravelErrors(validateTravel(draft))).toBe(false);
    expect(toTravelRequest(draft, 'v1').flights).toEqual([]);
  });

  it('un vuelo a medio llenar, un hotel sin nombre o con fechas al revés no se guardan', () => {
    const draft = toTravelDraft(withTravel);
    draft.flights.RETURN = { airlineName: 'LATAM', date: '', time: '', arrivalTime: '' };
    const hotel = { ...emptyHotel(), checkInDate: '2027-01-10', checkOutDate: '2027-01-09' };
    draft.hotels = [hotel];
    const errors = validateTravel(draft);
    expect(errors.flights.RETURN).toEqual(['date', 'time']);
    expect(errors.hotels[hotel.key]).toEqual(['name', 'order']);
  });

  it('avisa si el hotel pre crucero no termina el día del zarpe', () => {
    const draft = toTravelDraft(withTravel);
    const ok = {
      ...emptyHotel(),
      hotelName: 'H',
      checkInDate: '2027-01-09',
      checkOutDate: '2027-01-10',
    };
    const late = { ...ok, key: 'late', checkOutDate: '2027-01-11' };
    const post = { ...late, key: 'post', timing: 'POST_CRUISE' as const };
    draft.hotels = [ok, late, post];
    expect(preCruiseWarnings(draft, withTravel.departures)).toEqual(['late']);
  });

  it('quita los traslados vacíos', () => {
    const draft = { ...toTravelDraft(withTravel), transfers: [' Aeropuerto → hotel ', '  '] };
    expect(toTravelRequest(draft, 'v1').transfers).toEqual(['Aeropuerto → hotel']);
  });
});
