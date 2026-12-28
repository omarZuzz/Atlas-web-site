import {
  deadlineDaysSetting,
  deadlineTimeSetting,
  isExpiringSoon,
  isPubliclyVisible,
  latestDeadline,
  suggestedDeadline,
} from '@atlas/shared';

const DAY = 86_400_000;
const now = new Date('2027-01-01T15:00:00Z'); // 12:00 en Santiago (verano, UTC−3)

describe('Fecha límite (HU-CRU-30)', () => {
  it('sugiere N días antes de la primera salida a la hora configurada', () => {
    expect(suggestedDeadline('2027-01-10', 30, '23:59')).toBe('2026-12-11T23:59');
    expect(suggestedDeadline('2027-01-10', 0, '18:00')).toBe('2027-01-10T18:00');
    expect(latestDeadline('2027-03-07')).toBe('2027-03-07T23:59');
  });

  it('usa 30 días y 23:59 si la configuración no es válida', () => {
    expect(deadlineDaysSetting(5)).toBe(5);
    expect(deadlineDaysSetting(-1)).toBe(30);
    expect(deadlineDaysSetting('7')).toBe(30);
    expect(deadlineTimeSetting('08:30')).toBe('08:30');
    expect(deadlineTimeSetting('24:00')).toBe('23:59');
    expect(deadlineTimeSetting(null)).toBe('23:59');
  });
});

describe('Visible en el sitio (HU-CRU-31) y por vencer (HU-CRU-32)', () => {
  const departure = (departureDate: string, saleClosesAt: Date | null = null) => ({
    departureDate,
    status: 'ACTIVE',
    saleClosesAt,
  });
  const pkg = (overrides: Partial<Parameters<typeof isPubliclyVisible>[0]> = {}) => ({
    status: 'PUBLISHED',
    saleDeadlineAt: new Date(now.getTime() + 10 * DAY),
    departures: [departure('2027-01-10')],
    ...overrides,
  });

  it('se ve si está publicado, con fecha límite futura y alguna salida a la venta', () => {
    expect(isPubliclyVisible(pkg(), now)).toBe(true);
    expect(isPubliclyVisible(pkg({ status: 'DRAFT' }), now)).toBe(false);
    expect(isPubliclyVisible(pkg({ saleDeadlineAt: now }), now)).toBe(false);
    expect(isPubliclyVisible(pkg({ saleDeadlineAt: null }), now)).toBe(false);
  });

  it('una salida que zarpó o cerró su venta no cuenta; la del mismo día en Santiago sí', () => {
    expect(isPubliclyVisible(pkg({ departures: [departure('2026-12-31')] }), now)).toBe(false);
    expect(isPubliclyVisible(pkg({ departures: [departure('2027-01-01')] }), now)).toBe(true);
    expect(
      isPubliclyVisible(
        pkg({ departures: [departure('2027-01-10', new Date(now.getTime() - 1))] }),
        now,
      ),
    ).toBe(false);
    expect(
      isPubliclyVisible(
        pkg({ departures: [{ ...departure('2027-01-10'), status: 'SOLD_OUT' }] }),
        now,
      ),
    ).toBe(false);
  });

  it('por vencer: publicado con fecha límite dentro de 7 días, no después ni ya pasada', () => {
    const at = (days: number) => new Date(now.getTime() + days * DAY);
    expect(isExpiringSoon({ status: 'PUBLISHED', saleDeadlineAt: at(7) }, now)).toBe(true);
    expect(isExpiringSoon({ status: 'PUBLISHED', saleDeadlineAt: at(1) }, now)).toBe(true);
    expect(isExpiringSoon({ status: 'PUBLISHED', saleDeadlineAt: at(8) }, now)).toBe(false);
    expect(isExpiringSoon({ status: 'PUBLISHED', saleDeadlineAt: at(-1) }, now)).toBe(false);
    expect(isExpiringSoon({ status: 'DRAFT', saleDeadlineAt: at(1) }, now)).toBe(false);
  });
});
