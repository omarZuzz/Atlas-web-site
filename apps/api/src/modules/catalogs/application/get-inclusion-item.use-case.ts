import { Inject, Injectable } from '@nestjs/common';
import {
  INCLUSION_ITEM_REPOSITORY,
  type InclusionItemRecord,
  type InclusionItemRepository,
} from '../domain/inclusion-item.js';
import { findInclusionItemOrFail } from './inclusion-item-support.js';

@Injectable()
export class GetInclusionItemUseCase {
  constructor(@Inject(INCLUSION_ITEM_REPOSITORY) private readonly items: InclusionItemRepository) {}

  execute(id: string): Promise<InclusionItemRecord> {
    return findInclusionItemOrFail(this.items, id);
  }
}
