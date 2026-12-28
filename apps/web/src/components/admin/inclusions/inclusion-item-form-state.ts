import {
  INCLUSION_LABEL_MAX,
  type InclusionIcon,
  type InclusionItem,
  type InclusionSuggestedType,
  type SaveInclusionItemRequest,
} from '@atlas/shared';

export interface InclusionItemDraft {
  label: string;
  icon: InclusionIcon | '';
  suggestedType: InclusionSuggestedType;
}

export type InclusionItemErrors = Partial<Record<'label', 'required' | 'tooLong'>>;

export const toInclusionItemDraft = (item?: InclusionItem): InclusionItemDraft => ({
  label: item?.label ?? '',
  icon: item?.icon ?? '',
  suggestedType: item?.suggestedType ?? 'BOTH',
});

/** Igual que la API: espacios repetidos cuentan como uno (HU-CRU-07). */
const cleanLabel = (label: string) => label.trim().replace(/\s+/g, ' ');

export const validateInclusionItem = (draft: InclusionItemDraft): InclusionItemErrors => {
  const label = cleanLabel(draft.label);
  if (!label) return { label: 'required' };
  if (label.length > INCLUSION_LABEL_MAX) return { label: 'tooLong' };
  return {};
};

export const toInclusionItemRequest = (draft: InclusionItemDraft): SaveInclusionItemRequest => ({
  label: cleanLabel(draft.label),
  icon: draft.icon || null,
  suggestedType: draft.suggestedType,
});
