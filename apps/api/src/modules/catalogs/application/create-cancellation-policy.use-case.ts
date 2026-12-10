import { Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import {
  CANCELLATION_POLICY_REPOSITORY,
  type CancellationPolicyData,
  type CancellationPolicyRecord,
  type CancellationPolicyRepository,
} from '../domain/cancellation-policy.js';
import { CRUISE_LINE_REPOSITORY, type CruiseLineRepository } from '../domain/cruise-line.js';
import { policySnapshot, preparePolicy } from './cancellation-policy-support.js';
import { findCruiseLineOrFail } from './cruise-line-support.js';

/** HU-CRU-01: agrega una política (rango de noches + tramos) a la naviera. */
@Injectable()
export class CreateCancellationPolicyUseCase {
  constructor(
    @Inject(CRUISE_LINE_REPOSITORY) private readonly lines: CruiseLineRepository,
    @Inject(CANCELLATION_POLICY_REPOSITORY)
    private readonly policies: CancellationPolicyRepository,
    private readonly audit: AuditService,
  ) {}

  async execute(
    cruiseLineId: string,
    input: CancellationPolicyData,
    actor: ActorContext,
  ): Promise<CancellationPolicyRecord> {
    await findCruiseLineOrFail(this.lines, cruiseLineId);
    const data = await preparePolicy(this.policies, cruiseLineId, input);
    const policy = await this.policies.create(cruiseLineId, data);
    await this.audit.record({
      userId: actor.actorId,
      action: 'cancellation_policy.create',
      entity: 'cancellation_policies',
      entityId: policy.id,
      after: { cruiseLineId, ...policySnapshot(policy) },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return policy;
  }
}
