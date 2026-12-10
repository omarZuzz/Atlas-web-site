import {
  CABIN_SIZE_PATTERN,
  type CabinCategory,
  type MediaFile,
  type SaveCabinCategoryRequest,
} from '@atlas/shared';
import { amountToInput, normalizeAmount } from '@/lib/money-input';

export const CABIN_NAME_MAX = 80;
export const CABIN_DESCRIPTION_MAX = 2000;

export interface CabinDraft {
  name: string;
  description: string;
  sizeMin: string;
  sizeMax: string;
  photo: MediaFile | null;
}

export type CabinErrors = Partial<
  Record<keyof CabinDraft, 'required' | 'tooLong' | 'size' | 'sizeOrder'>
>;

export const toCabinDraft = (category?: CabinCategory): CabinDraft => ({
  name: category?.name ?? '',
  description: category?.description ?? '',
  sizeMin: amountToInput(category?.sizeMinM2 ?? null),
  sizeMax: amountToInput(category?.sizeMaxM2 ?? null),
  photo: category?.media ?? null,
});

const sizeOrNull = (value: string) => (value.trim() ? normalizeAmount(value) : null);

/** Las mismas reglas del DTO y del caso de uso de la API (HU-CRU-03). */
export const validateCabin = (draft: CabinDraft): CabinErrors => {
  const errors: CabinErrors = {};
  const name = draft.name.trim();
  if (!name) errors.name = 'required';
  else if (name.length > CABIN_NAME_MAX) errors.name = 'tooLong';
  if (draft.description.trim().length > CABIN_DESCRIPTION_MAX) errors.description = 'tooLong';
  const min = sizeOrNull(draft.sizeMin);
  const max = sizeOrNull(draft.sizeMax);
  if (min !== null && !CABIN_SIZE_PATTERN.test(min)) errors.sizeMin = 'size';
  if (max !== null && !CABIN_SIZE_PATTERN.test(max)) errors.sizeMax = 'size';
  if (!errors.sizeMin && !errors.sizeMax && min !== null && max !== null) {
    if (Number(max) < Number(min)) errors.sizeMax = 'sizeOrder';
  }
  return errors;
};

export const toCabinRequest = (draft: CabinDraft): SaveCabinCategoryRequest => ({
  name: draft.name.trim(),
  description: draft.description.trim() || null,
  sizeMinM2: sizeOrNull(draft.sizeMin),
  sizeMaxM2: sizeOrNull(draft.sizeMax),
  mediaId: draft.photo?.id ?? null,
});
