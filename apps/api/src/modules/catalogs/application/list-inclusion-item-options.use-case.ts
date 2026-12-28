import { Inject, Injectable } from '@nestjs/common';
import {
  INCLUSION_ITEM_REPOSITORY,
  type InclusionItemRecord,
  type InclusionItemRepository,
} from '../domain/inclusion-item.js';

/** HU-CRU-07: ítems activos para marcar en el paquete o en la naviera. */
@Injectable()
export class ListInclusionItemOptionsUseCase {
  constructor(@Inject(INCLUSION_ITEM_REPOSITORY) private readonly items: InclusionItemRepository) {}

  execute(): Promise<InclusionItemRecord[]> {
    return this.items.listActive();
  }
}
