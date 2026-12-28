import {
  BadRequestException,
  Inject,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { CRUISE_LINE_REPOSITORY, type CruiseLineRepository } from '../domain/cruise-line.js';
import {
  CRUISE_LINE_INCLUSION_REPOSITORY,
  INCLUSION_ITEM_REPOSITORY,
  type CruiseLineInclusionData,
  type CruiseLineInclusionRepository,
  type InclusionItemRepository,
} from '../domain/inclusion-item.js';
import { CRUISE_LINE_INCLUSION_MESSAGES } from './catalog-messages.js';
import { findCruiseLineOrFail } from './cruise-line-support.js';
import {
  ListCruiseLineInclusionsUseCase,
  type CruiseLineInclusionView,
} from './list-cruise-line-inclusions.use-case.js';

/**
 * D-35: reemplaza los ítems habituales de la naviera. Un ítem inactivo que ya estaba se puede
 * conservar; agregar uno inactivo, no (igual que en los selectores).
 */
@Injectable()
export class SaveCruiseLineInclusionsUseCase {
  constructor(
    @Inject(CRUISE_LINE_REPOSITORY) private readonly lines: CruiseLineRepository,
    @Inject(CRUISE_LINE_INCLUSION_REPOSITORY)
    private readonly inclusions: CruiseLineInclusionRepository,
    @Inject(INCLUSION_ITEM_REPOSITORY) private readonly items: InclusionItemRepository,
    private readonly list: ListCruiseLineInclusionsUseCase,
    private readonly audit: AuditService,
  ) {}

  async execute(
    cruiseLineId: string,
    input: readonly CruiseLineInclusionData[],
    actor: ActorContext,
  ): Promise<CruiseLineInclusionView[]> {
    await findCruiseLineOrFail(this.lines, cruiseLineId);
    const data = input.map((row) => ({ ...row, detail: row.detail?.trim() || null }));
    const ids = data.map((row) => row.inclusionItemId);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException(CRUISE_LINE_INCLUSION_MESSAGES.duplicated);
    }
    const before = await this.inclusions.listByCruiseLine(cruiseLineId);
    const found = await this.items.findManyByIds(ids);
    const missing = ids.length - found.length;
    if (missing > 0) {
      throw new UnprocessableEntityException(CRUISE_LINE_INCLUSION_MESSAGES.itemNotFound(missing));
    }
    const kept = new Set(before.map((row) => row.inclusionItemId));
    const inactiveAdded = found.filter((item) => !item.isActive && !kept.has(item.id));
    if (inactiveAdded.length > 0) {
      throw new UnprocessableEntityException(
        CRUISE_LINE_INCLUSION_MESSAGES.itemInactive(inactiveAdded.map((i) => i.label).join(', ')),
      );
    }
    await this.inclusions.replace(cruiseLineId, data);
    await this.audit.record({
      userId: actor.actorId,
      action: 'cruise_line.inclusions.update',
      entity: 'cruise_lines',
      entityId: cruiseLineId,
      before: { items: before.map((row) => ({ ...row })) },
      after: { items: data.map((row) => ({ ...row })) },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return this.list.execute(cruiseLineId);
  }
}
