import { Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import {
  CANCELLATION_POLICY_REPOSITORY,
  type CancellationPolicyData,
  type CancellationPolicyRecord,
  type CancellationPolicyRepository,
} from '../domain/cancellation-policy.js';
import { findPolicyOrFail, policySnapshot, preparePolicy } from './cancellation-policy-support.js';

/**
 * HU-CRU-01: edita la política y reemplaza sus tramos. Los paquetes ya creados tienen su copia
 * (HU-CRU-22 · criterio 1) y no cambian.
 */
@Injectable()
export class UpdateCancellationPolicyUseCase {
  constructor(
    @Inject(CANCELLATION_POLICY_REPOSITORY)
    private readonly policies: CancellationPolicyRepository,
    private readonly audit: AuditService,
  ) {}

  async execute(
    cruiseLineId: string,
    id: string,
    input: CancellationPolicyData,
    actor: ActorContext,
  ): Promise<CancellationPolicyRecord> {
    const before = await findPolicyOrFail(this.policies, cruiseLineId, id);
    const data = await preparePolicy(this.policies, cruiseLineId, input, id);
    const policy = await this.policies.update(id, data);
    await this.audit.record({
      userId: actor.actorId,
      action: 'cancellation_policy.update',
      entity: 'cancellation_policies',
      entityId: id,
      before: policySnapshot(before),
      after: policySnapshot(policy),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return policy;
  }
}
