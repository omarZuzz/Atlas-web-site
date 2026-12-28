import { describe, expect, it } from 'vitest';
import type { CancellationPolicy, MediaFile } from '@atlas/shared';
import {
  toCruiseLineDraft,
  toCruiseLineRequest,
  validateCruiseLine,
} from './cruise-line-form-state';
import {
  emptyTier,
  hasPolicyErrors,
  toPolicyDraft,
  toPolicyRequest,
  validatePolicy,
} from './policy-editor-state';

const logo = { id: 'media-1', mimeType: 'image/svg+xml' } as MediaFile;

describe('formulario de naviera (HU-CRU-01)', () => {
  it('exige nombre y logo, y valida los montos', () => {
    expect(validateCruiseLine(toCruiseLineDraft())).toEqual({ name: 'required', logo: 'required' });
    const draft = { ...toCruiseLineDraft(), name: 'Virgin', logo, tipsPrepaid: '20,555' };
    expect(validateCruiseLine(draft)).toEqual({ tipsPrepaid: 'invalid' });
  });

  it('arma la petición con montos normalizados y vacíos como null', () => {
    const draft = {
      ...toCruiseLineDraft(),
      name: ' Virgin ',
      logo,
      tipsPrepaid: '20',
      tipsOnboard: '22,5',
    };
    expect(toCruiseLineRequest(draft)).toEqual({
      name: 'Virgin',
      logoMediaId: 'media-1',
      tipsPrepaidPerNightUsd: '20',
      tipsOnboardPerNightUsd: '22.5',
      tipsNotes: null,
    });
  });
});

describe('editor de política de cancelación', () => {
  const policy: CancellationPolicy = {
    id: 'p1',
    cruiseLineId: 'l1',
    name: 'Menos de 15 noches',
    minNights: null,
    maxNights: 14,
    isActive: true,
    tiers: [
      {
        daysBeforeMin: 30,
        daysBeforeMax: null,
        penaltyType: 'FIXED_USD_PER_PASSENGER',
        penaltyValue: '50.00',
      },
      {
        daysBeforeMin: 0,
        daysBeforeMax: 29,
        penaltyType: 'PERCENT_OF_TOTAL',
        penaltyValue: '100.00',
      },
    ],
    updatedAt: '2026-12-10T00:00:00.000Z',
  };

  it('una política guardada no tiene errores y se reenvía igual', () => {
    const draft = toPolicyDraft(policy);
    expect(hasPolicyErrors(validatePolicy(draft))).toBe(false);
    expect(toPolicyRequest(draft)).toMatchObject({
      maxNights: 14,
      tiers: [
        { daysBeforeMin: 30, daysBeforeMax: null, penaltyValue: '50' },
        { daysBeforeMin: 0, daysBeforeMax: 29, penaltyValue: '100' },
      ],
    });
  });

  it('muestra el hueco con la cifra (función compartida con la API)', () => {
    const draft = toPolicyDraft(policy);
    draft.tiers[1]!.daysBeforeMax = '20';
    expect(validatePolicy(draft).tierIssues).toEqual(['Hay un hueco: faltan los días 21 a 29.']);
  });

  it('marca las filas incompletas antes de revisar la tabla', () => {
    const draft = {
      ...toPolicyDraft(policy),
      tiers: [...toPolicyDraft(policy).tiers, emptyTier()],
    };
    const errors = validatePolicy(draft);
    expect(errors.tiers[2]).toEqual({ daysBeforeMin: 'invalid', penaltyValue: 'invalid' });
    expect(errors.tierIssues).toEqual([]);
  });

  it('el máximo de noches no puede ser menor que el mínimo', () => {
    const draft = { ...toPolicyDraft(policy), minNights: '15', maxNights: '10' };
    expect(validatePolicy(draft).maxNights).toBe('order');
  });
});
