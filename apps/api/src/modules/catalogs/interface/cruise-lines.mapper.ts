import type { CruiseLineView } from '../application/cruise-line-view.js';
import type { CancellationPolicyRecord } from '../domain/cancellation-policy.js';
import type { CancellationPolicyDto, CruiseLineDto } from './cruise-lines-response.dto.js';

export const toCruiseLineDto = (line: CruiseLineView): CruiseLineDto => ({
  id: line.id,
  name: line.name,
  logo: line.logo,
  tipsPrepaidPerNightUsd: line.tipsPrepaidPerNightUsd,
  tipsOnboardPerNightUsd: line.tipsOnboardPerNightUsd,
  tipsNotes: line.tipsNotes,
  isActive: line.isActive,
  shipCount: line.shipCount,
  updatedAt: line.updatedAt.toISOString(),
});

export const toCancellationPolicyDto = (
  policy: CancellationPolicyRecord,
): CancellationPolicyDto => ({
  id: policy.id,
  cruiseLineId: policy.cruiseLineId,
  name: policy.name,
  minNights: policy.minNights,
  maxNights: policy.maxNights,
  isActive: policy.isActive,
  tiers: policy.tiers.map((tier) => ({ ...tier })),
  updatedAt: policy.updatedAt.toISOString(),
});
