import { daysInRange, hotelNights, itineraryDates, preCruiseMismatch } from '@atlas/shared';
import { validateFlightsForSubmit, validateItineraryForSubmit } from './package-travel.js';

describe('Itinerario y viaje · reglas', () => {
  it('HU-CRU-15 · criterio 2: MSC Meraviglia zarpa el domingo 10/01/2027 y vuelve el domingo 17', () => {
    const dates = itineraryDates('2027-01-10', 8);
    expect(dates[0]).toEqual({ dayNumber: 1, date: '2027-01-10', weekday: 0 });
    expect(dates[7]).toEqual({ dayNumber: 8, date: '2027-01-17', weekday: 0 });
    expect(dates.map((row) => row.weekday)).toEqual([0, 1, 2, 3, 4, 5, 6, 0]);
  });

  it('cruza el cambio de mes y de año, y el horario de verano de Santiago, sin desfase', () => {
    expect(itineraryDates('2026-12-30', 4).map((row) => row.date)).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ]);
    // Chile cambia de horario el primer sábado de abril y de septiembre.
    expect(itineraryDates('2027-04-03', 2).map((row) => row.weekday)).toEqual([6, 0]);
  });

  it('cuenta los días de un rango, ambas fechas incluidas', () => {
    expect(daysInRange('2027-01-10', '2027-01-17')).toBe(8);
    expect(daysInRange('2027-01-10', '2027-01-10')).toBe(1);
    expect(daysInRange('2027-01-17', '2027-01-10')).toBeNull();
    expect(daysInRange('2027-02-30', '2027-03-01')).toBeNull();
  });

  it('HU-CRU-15 · criterio 4: el primer y el último día deben ser puertos', () => {
    const port = { dayType: 'PORT' } as const;
    const sea = { dayType: 'AT_SEA' } as const;
    expect(validateItineraryForSubmit([port, sea, port])).toBeNull();
    expect(validateItineraryForSubmit([port, sea])).toBe(
      'El primer y el último día deben ser puertos.',
    );
    expect(validateItineraryForSubmit([])).not.toBeNull();
  });

  it('HU-CRU-16: con "Incluye vuelo" debe haber al menos un tramo', () => {
    expect(validateFlightsForSubmit({ includesFlights: true, flights: [] })).not.toBeNull();
    expect(validateFlightsForSubmit({ includesFlights: true, flights: [{}] })).toBeNull();
    expect(validateFlightsForSubmit({ includesFlights: false, flights: [] })).toBeNull();
  });

  it('HU-CRU-17: noches de hotel y aviso del pre crucero', () => {
    expect(hotelNights('2027-01-09', '2027-01-10')).toBe(1);
    expect(hotelNights('2027-01-10', '2027-01-10')).toBeNull();
    expect(preCruiseMismatch('2027-01-10', '2027-01-10')).toBe(false);
    expect(preCruiseMismatch('2027-01-09', '2027-01-10')).toBe(true);
  });
});
