import { Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { DuplicateEntryError } from '../../../shared/persistence/persistence-errors.js';
import { AuditService } from '../../audit/application/audit.service.js';
import {
  INCLUSION_ITEM_REPOSITORY,
  type InclusionItemData,
  type InclusionItemRecord,
  type InclusionItemRepository,
} from '../domain/inclusion-item.js';
import { inclusionItemSnapshot, normalizeInclusionItem } from './inclusion-item-support.js';

export interface QuickInclusionResult {
  item: InclusionItemRecord;
  created: boolean;
}

/**
 * HU-CRU-07 · criterios 1 a 3: "+ Crear ítem" desde el paquete (también sin `catalogs.manage`).
 * Si el texto ya existe (sin importar mayúsculas ni tildes) devuelve el existente en lugar de
 * duplicarlo; la web lo marca en el paquete y avisa que ya existía.
 */
@Injectable()
export class QuickCreateInclusionItemUseCase {
  constructor(
    @Inject(INCLUSION_ITEM_REPOSITORY) private readonly items: InclusionItemRepository,
    private readonly audit: AuditService,
  ) {}

  async execute(input: InclusionItemData, actor: ActorContext): Promise<QuickInclusionResult> {
    const data = normalizeInclusionItem(input);
    const existing = await this.items.findByLabel(data.label);
    if (existing) return { item: existing, created: false };
    try {
      const item = await this.items.create(data);
      await this.audit.record({
        userId: actor.actorId,
        action: 'inclusion_item.create',
        entity: 'inclusion_items',
        entityId: item.id,
        after: { ...inclusionItemSnapshot(item), source: 'package' },
        ip: actor.ip,
        userAgent: actor.userAgent,
      });
      return { item, created: true };
    } catch (error) {
      // Otro usuario lo creó al mismo tiempo: se usa ese.
      if (error instanceof DuplicateEntryError) {
        const raced = await this.items.findByLabel(data.label);
        if (raced) return { item: raced, created: false };
      }
      throw error;
    }
  }
}
