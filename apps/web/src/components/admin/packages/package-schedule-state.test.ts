import { describe, expect, it } from 'vitest';
import { detail } from './package-detail.fixture';
import { toScheduleDraft, toScheduleRequest, validateSchedule } from './package-schedule-state';

describe('Paso 8 · vigencia en hora de Santiago (D-64)', () => {
  it('muestra en hora de Santiago lo que la API guarda en UTC', () => {
    const draft = toScheduleDraft({
      ...detail,
      saleDeadlineAt: '2027-01-06T02:59:00.000Z',
      publishFrom: null,
    });
    expect(draft).toEqual({ saleDeadlineAt: '2027-01-05T23:59', publishFrom: '' });
    expect(toScheduleRequest(draft, 'v1')).toEqual({
      updatedAt: 'v1',
      saleDeadlineAt: '2027-01-05T23:59',
      publishFrom: null,
    });
  });

  it('rechaza fechas incompletas y la publicación posterior a la fecha límite', () => {
    expect(validateSchedule({ saleDeadlineAt: '2027-01-05', publishFrom: '' })).toEqual([
      'deadline',
    ]);
    expect(
      validateSchedule({ saleDeadlineAt: '2027-01-05T23:59', publishFrom: '2027-01-06T09:00' }),
    ).toEqual(['order']);
    expect(validateSchedule({ saleDeadlineAt: '', publishFrom: '' })).toEqual([]);
  });
});
