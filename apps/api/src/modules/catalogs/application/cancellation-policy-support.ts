import {
  BadRequestException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  describeTierIssue,
  formatNightRange,
  nightRangesOverlap,
  validateCancellationTiers,
  type CancellationTierInput,
} from '@atlas/shared';
import type {
  CancellationPolicyData,
  CancellationPolicyRecord,
  CancellationPolicyRepository,
} from '../domain/cancellation-policy.js';
import { CANCELLATION_POLICY_MESSAGES } from './catalog-messages.js';

/** De más días a menos, como se muestra la tabla en la ficha (ejemplo de HU-CRU-22). */
const byDaysDesc = (a: CancellationTierInput, b: CancellationTierInput) =>
  b.daysBeforeMin - a.daysBeforeMin;

/**
 * Valida la política antes de guardarla (D-34): noches en orden (400), tramos completos sin
 * huecos ni solapes (422 con todos los problemas) y sin solaparse con otra política activa de la
 * misma naviera (422).
 */
export const preparePolicy = async (
  policies: CancellationPolicyRepository,
  cruiseLineId: string,
  input: CancellationPolicyData,
  excludeId?: string,
): Promise<CancellationPolicyData> => {
  if (input.minNights !== null && input.maxNights !== null && input.maxNights < input.minNights) {
    throw new BadRequestException(CANCELLATION_POLICY_MESSAGES.nightsOrder);
  }
  const issues = validateCancellationTiers(input.tiers);
  if (issues.length > 0) throw new UnprocessableEntityException(issues.map(describeTierIssue));

  if (input.isActive) {
    const others = (await policies.listByCruiseLine(cruiseLineId)).filter(
      (policy) => policy.isActive && policy.id !== excludeId,
    );
    const clash = others.find((policy) => nightRangesOverlap(policy, input));
    if (clash) {
      throw new UnprocessableEntityException(
        CANCELLATION_POLICY_MESSAGES.nightsOverlap(clash.name, formatNightRange(clash)),
      );
    }
  }
  return { ...input, name: input.name.trim(), tiers: [...input.tiers].sort(byDaysDesc) };
};

export const findPolicyOrFail = async (
  policies: CancellationPolicyRepository,
  cruiseLineId: string,
  id: string,
): Promise<CancellationPolicyRecord> => {
  const policy = await policies.findById(id);
  if (!policy || policy.cruiseLineId !== cruiseLineId) {
    throw new NotFoundException(CANCELLATION_POLICY_MESSAGES.notFound);
  }
  return policy;
};

/** Lo que se guarda en la auditoría de una política, con sus tramos. */
export const policySnapshot = (policy: CancellationPolicyRecord) => ({
  name: policy.name,
  minNights: policy.minNights,
  maxNights: policy.maxNights,
  isActive: policy.isActive,
  tiers: policy.tiers.map((tier) => ({ ...tier })),
});
