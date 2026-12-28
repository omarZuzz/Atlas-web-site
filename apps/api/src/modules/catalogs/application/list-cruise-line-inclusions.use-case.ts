import { Inject, Injectable } from '@nestjs/common';
import { CRUISE_LINE_REPOSITORY, type CruiseLineRepository } from '../domain/cruise-line.js';
import {
  CRUISE_LINE_INCLUSION_REPOSITORY,
  INCLUSION_ITEM_REPOSITORY,
  type CruiseLineInclusionData,
  type CruiseLineInclusionRepository,
  type InclusionItemRecord,
  type InclusionItemRepository,
} from '../domain/inclusion-item.js';
import { findCruiseLineOrFail } from './cruise-line-support.js';

export interface CruiseLineInclusionView extends CruiseLineInclusionData {
  item: InclusionItemRecord;
}

/** D-35: ítems habituales de la naviera, en su orden (se precargan al crear un paquete). */
@Injectable()
export class ListCruiseLineInclusionsUseCase {
  constructor(
    @Inject(CRUISE_LINE_REPOSITORY) private readonly lines: CruiseLineRepository,
    @Inject(CRUISE_LINE_INCLUSION_REPOSITORY)
    private readonly inclusions: CruiseLineInclusionRepository,
    @Inject(INCLUSION_ITEM_REPOSITORY) private readonly items: InclusionItemRepository,
  ) {}

  async execute(cruiseLineId: string): Promise<CruiseLineInclusionView[]> {
    await findCruiseLineOrFail(this.lines, cruiseLineId);
    const rows = await this.inclusions.listByCruiseLine(cruiseLineId);
    const items = new Map(
      (await this.items.findManyByIds(rows.map((r) => r.inclusionItemId))).map((i) => [i.id, i]),
    );
    return rows.flatMap((row) => {
      const item = items.get(row.inclusionItemId);
      return item ? [{ ...row, item }] : [];
    });
  }
}
