import { packagePublishIssues } from './package-publish.js';
import type { PackageRecord } from './package.js';

const NOW = new Date('2026-12-16T12:00:00Z');

/** Paquete listo para publicar salvo lo que cambie cada prueba (solo los campos que leen las reglas). */
const ready = (overrides: Partial<PackageRecord> = {}): PackageRecord =>
  ({
    summary: 'Caribe y Bahamas',
    description: 'Crucero de 7 noches.',
    departures: [
      {
        status: 'ACTIVE',
        departureDate: '2027-01-10',
        saleClosesAt: null,
        priceFromUsd: '799.00',
      },
    ],
    itineraryDays: [{ dayType: 'PORT' }, { dayType: 'SEA' }, { dayType: 'PORT' }],
    cancellationTiers: [],
    saleDeadlineAt: new Date('2027-01-05T12:00:00Z'),
    ...overrides,
  }) as unknown as PackageRecord;

describe('packagePublishIssues · política de cancelación (D-89)', () => {
  it('se puede publicar sin política de cancelación', () => {
    expect(packagePublishIssues(ready(), NOW)).toEqual([]);
  });

  it('si se cargan tramos, deben cumplir D-34', () => {
    const tiers = [
      {
        daysBeforeMin: 10,
        daysBeforeMax: null,
        penaltyType: 'PERCENT_OF_TOTAL',
        penaltyValue: '50',
      },
    ] as unknown as PackageRecord['cancellationTiers'];
    expect(packagePublishIssues(ready({ cancellationTiers: tiers }), NOW)).toEqual([
      'CANCELLATION_INVALID',
    ]);
  });

  it('una política completa no genera avisos', () => {
    const tiers = [
      { daysBeforeMin: 0, daysBeforeMax: 29, penaltyType: 'PERCENT_OF_TOTAL', penaltyValue: '100' },
      {
        daysBeforeMin: 30,
        daysBeforeMax: null,
        penaltyType: 'FIXED_USD_PER_PASSENGER',
        penaltyValue: '50',
      },
    ] as unknown as PackageRecord['cancellationTiers'];
    expect(packagePublishIssues(ready({ cancellationTiers: tiers }), NOW)).toEqual([]);
  });
});
