import { Inject, Injectable } from '@nestjs/common';
import {
  CANCELLATION_POLICY_REPOSITORY,
  type CancellationPolicyRecord,
  type CancellationPolicyRepository,
} from '../domain/cancellation-policy.js';
import { CRUISE_LINE_REPOSITORY, type CruiseLineRepository } from '../domain/cruise-line.js';
import { findCruiseLineOrFail } from './cruise-line-support.js';

/** HU-CRU-01: políticas de cancelación de la naviera, desde su ficha. */
@Injectable()
export class ListCancellationPoliciesUseCase {
  constructor(
    @Inject(CRUISE_LINE_REPOSITORY) private readonly lines: CruiseLineRepository,
    @Inject(CANCELLATION_POLICY_REPOSITORY)
    private readonly policies: CancellationPolicyRepository,
  ) {}

  async execute(cruiseLineId: string): Promise<CancellationPolicyRecord[]> {
    await findCruiseLineOrFail(this.lines, cruiseLineId);
    return this.policies.listByCruiseLine(cruiseLineId);
  }
}
