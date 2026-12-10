import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import {
  CABIN_CATEGORY_REPOSITORY,
  type CabinCategoryRepository,
} from '../domain/cabin-category.js';
import { SHIP_REPOSITORY, type ShipRepository } from '../domain/ship.js';
import { CABIN_CATEGORY_MESSAGES } from './catalog-messages.js';
import { findShipForCabinsOrFail } from './cabin-category-support.js';

/** HU-CRU-03: orden por arrastre. Recibe todas las categorías del barco en el orden nuevo. */
@Injectable()
export class ReorderCabinCategoriesUseCase {
  constructor(
    @Inject(SHIP_REPOSITORY) private readonly ships: ShipRepository,
    @Inject(CABIN_CATEGORY_REPOSITORY) private readonly cabins: CabinCategoryRepository,
    private readonly audit: AuditService,
  ) {}

  async execute(shipId: string, ids: readonly string[], actor: ActorContext): Promise<void> {
    await findShipForCabinsOrFail(this.ships, shipId);
    const current = (await this.cabins.listByShip(shipId)).map((c) => c.id);
    const sameSet =
      ids.length === current.length &&
      new Set(ids).size === ids.length &&
      ids.every((id) => current.includes(id));
    if (!sameSet) throw new BadRequestException(CABIN_CATEGORY_MESSAGES.orderMismatch);
    await this.cabins.reorder(shipId, ids);
    await this.audit.record({
      userId: actor.actorId,
      action: 'cabin_category.reorder',
      entity: 'ships',
      entityId: shipId,
      before: { order: current },
      after: { order: [...ids] },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
  }
}
