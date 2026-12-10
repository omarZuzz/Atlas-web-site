import { ConflictException, Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import {
  CANCELLATION_POLICY_REPOSITORY,
  type CancellationPolicyRepository,
} from '../domain/cancellation-policy.js';
import { CANCELLATION_POLICY_MESSAGES } from './catalog-messages.js';
import { CatalogUsageRegistry } from './catalog-usage.registry.js';
import { findPolicyOrFail, policySnapshot } from './cancellation-policy-support.js';

/**
 * Una política que usan paquetes no se elimina, solo se desactiva. La llave es SET NULL (la base no
 * lo impediría): la regla vive aquí, con el proveedor de uso de `packages`.
 */
@Injectable()
export class DeleteCancellationPolicyUseCase {
  constructor(
    @Inject(CANCELLATION_POLICY_REPOSITORY)
    private readonly policies: CancellationPolicyRepository,
    private readonly usages: CatalogUsageRegistry,
    private readonly audit: AuditService,
  ) {}

  async execute(cruiseLineId: string, id: string, actor: ActorContext): Promise<void> {
    const policy = await findPolicyOrFail(this.policies, cruiseLineId, id);
    const used = await this.usages.count('cancellation_policy', id);
    if (used > 0) throw new ConflictException(CANCELLATION_POLICY_MESSAGES.inUse(used));
    await this.policies.delete(id);
    await this.audit.record({
      userId: actor.actorId,
      action: 'cancellation_policy.delete',
      entity: 'cancellation_policies',
      entityId: id,
      before: { cruiseLineId, ...policySnapshot(policy) },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
  }
}
