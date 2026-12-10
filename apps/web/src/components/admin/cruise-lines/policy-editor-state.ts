import {
  describeTierIssue,
  validateCancellationTiers,
  type CancellationPolicy,
  type CancellationTier,
  type PenaltyType,
  type SaveCancellationPolicyRequest,
} from '@atlas/shared';
import { amountToInput, isUsdAmount, normalizeAmount } from '@/lib/money-input';

export const POLICY_NAME_MAX = 120;

export interface TierDraft {
  /** Clave estable para React (no se envía). */
  key: string;
  daysBeforeMin: string;
  daysBeforeMax: string;
  penaltyType: PenaltyType;
  penaltyValue: string;
}

export interface PolicyDraft {
  name: string;
  minNights: string;
  maxNights: string;
  isActive: boolean;
  tiers: TierDraft[];
}

let keySeq = 0;
const nextKey = () => {
  keySeq += 1;
  return `tier-${keySeq}`;
};

export const emptyTier = (): TierDraft => ({
  key: nextKey(),
  daysBeforeMin: '',
  daysBeforeMax: '',
  penaltyType: 'PERCENT_OF_TOTAL',
  penaltyValue: '',
});

const tierToDraft = (tier: CancellationTier): TierDraft => ({
  key: nextKey(),
  daysBeforeMin: String(tier.daysBeforeMin),
  daysBeforeMax: tier.daysBeforeMax === null ? '' : String(tier.daysBeforeMax),
  penaltyType: tier.penaltyType,
  penaltyValue: amountToInput(tier.penaltyValue),
});

const nightsToInput = (value: number | null | undefined) =>
  value === null || value === undefined ? '' : String(value);

export const toPolicyDraft = (policy?: CancellationPolicy): PolicyDraft => ({
  name: policy?.name ?? '',
  minNights: nightsToInput(policy?.minNights),
  maxNights: nightsToInput(policy?.maxNights),
  isActive: policy?.isActive ?? true,
  tiers: policy ? policy.tiers.map(tierToDraft) : [{ ...emptyTier(), daysBeforeMin: '0' }],
});

const isWhole = (value: string) => /^\d{1,5}$/.test(value.trim());
const wholeOrNull = (value: string) => (value.trim() ? Number(value.trim()) : null);

export interface PolicyErrors {
  name?: 'required' | 'tooLong';
  minNights?: 'invalid';
  maxNights?: 'invalid' | 'order';
  /** Errores por fila de tramo, en el mismo orden. */
  tiers: Partial<Record<'daysBeforeMin' | 'daysBeforeMax' | 'penaltyValue', 'invalid'>>[];
  /** Huecos, solapes y demás problemas de la tabla, con la cifra (función compartida). */
  tierIssues: string[];
}

export const hasPolicyErrors = (errors: PolicyErrors): boolean =>
  Boolean(errors.name || errors.minNights || errors.maxNights) ||
  errors.tiers.some((row) => Object.keys(row).length > 0) ||
  errors.tierIssues.length > 0;

export const validatePolicy = (draft: PolicyDraft): PolicyErrors => {
  const errors: PolicyErrors = { tiers: [], tierIssues: [] };
  const name = draft.name.trim();
  if (!name) errors.name = 'required';
  else if (name.length > POLICY_NAME_MAX) errors.name = 'tooLong';
  if (draft.minNights.trim() && !isWhole(draft.minNights)) errors.minNights = 'invalid';
  if (draft.maxNights.trim() && !isWhole(draft.maxNights)) errors.maxNights = 'invalid';
  const min = wholeOrNull(draft.minNights);
  const max = wholeOrNull(draft.maxNights);
  if (!errors.minNights && !errors.maxNights && min !== null && max !== null && max < min) {
    errors.maxNights = 'order';
  }

  errors.tiers = draft.tiers.map((tier) => {
    const row: PolicyErrors['tiers'][number] = {};
    if (!isWhole(tier.daysBeforeMin)) row.daysBeforeMin = 'invalid';
    if (tier.daysBeforeMax.trim() && !isWhole(tier.daysBeforeMax)) row.daysBeforeMax = 'invalid';
    if (!isUsdAmount(tier.penaltyValue)) row.penaltyValue = 'invalid';
    return row;
  });
  if (errors.tiers.every((row) => Object.keys(row).length === 0)) {
    errors.tierIssues = validateCancellationTiers(toTiers(draft)).map(describeTierIssue);
  }
  return errors;
};

const toTiers = (draft: PolicyDraft): CancellationTier[] =>
  draft.tiers.map((tier) => ({
    daysBeforeMin: Number(tier.daysBeforeMin.trim()),
    daysBeforeMax: wholeOrNull(tier.daysBeforeMax),
    penaltyType: tier.penaltyType,
    penaltyValue: normalizeAmount(tier.penaltyValue),
  }));

export const toPolicyRequest = (draft: PolicyDraft): SaveCancellationPolicyRequest => ({
  name: draft.name.trim(),
  minNights: wholeOrNull(draft.minNights),
  maxNights: wholeOrNull(draft.maxNights),
  isActive: draft.isActive,
  tiers: toTiers(draft),
});
