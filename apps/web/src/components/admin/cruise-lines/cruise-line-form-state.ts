import type { CruiseLine, MediaFile, SaveCruiseLineRequest } from '@atlas/shared';
import { amountToInput, isUsdAmount, normalizeAmount } from '@/lib/money-input';

export const CRUISE_LINE_NAME_MAX = 120;
export const TIPS_NOTES_MAX = 500;

export interface CruiseLineDraft {
  name: string;
  logo: MediaFile | null;
  tipsPrepaid: string;
  tipsOnboard: string;
  tipsNotes: string;
}

export type CruiseLineErrors = Partial<
  Record<keyof CruiseLineDraft, 'required' | 'tooLong' | 'invalid'>
>;

export const toCruiseLineDraft = (line?: CruiseLine): CruiseLineDraft => ({
  name: line?.name ?? '',
  logo: line?.logo ?? null,
  tipsPrepaid: amountToInput(line?.tipsPrepaidPerNightUsd ?? null),
  tipsOnboard: amountToInput(line?.tipsOnboardPerNightUsd ?? null),
  tipsNotes: line?.tipsNotes ?? '',
});

const amountError = (value: string) =>
  value.trim() && !isUsdAmount(value) ? 'invalid' : undefined;

/** Las mismas reglas del DTO de la API (HU-CRU-01). */
export const validateCruiseLine = (draft: CruiseLineDraft): CruiseLineErrors => {
  const errors: CruiseLineErrors = {};
  const name = draft.name.trim();
  if (!name) errors.name = 'required';
  else if (name.length > CRUISE_LINE_NAME_MAX) errors.name = 'tooLong';
  if (!draft.logo) errors.logo = 'required';
  const prepaid = amountError(draft.tipsPrepaid);
  if (prepaid) errors.tipsPrepaid = prepaid;
  const onboard = amountError(draft.tipsOnboard);
  if (onboard) errors.tipsOnboard = onboard;
  if (draft.tipsNotes.trim().length > TIPS_NOTES_MAX) errors.tipsNotes = 'tooLong';
  return errors;
};

const amountOrNull = (value: string) => (value.trim() ? normalizeAmount(value) : null);

export const toCruiseLineRequest = (draft: CruiseLineDraft): SaveCruiseLineRequest => ({
  name: draft.name.trim(),
  logoMediaId: draft.logo?.id ?? '',
  tipsPrepaidPerNightUsd: amountOrNull(draft.tipsPrepaid),
  tipsOnboardPerNightUsd: amountOrNull(draft.tipsOnboard),
  tipsNotes: draft.tipsNotes.trim() || null,
});
