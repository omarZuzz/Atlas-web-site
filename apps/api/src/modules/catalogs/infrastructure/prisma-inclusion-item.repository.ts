import { Injectable } from '@nestjs/common';
import type { CatalogListFilter, CatalogPage } from '../../../shared/catalog/catalog-list.js';
import { translatePrismaError } from '../../../shared/prisma/prisma-errors.js';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import type {
  CruiseLineInclusionData,
  CruiseLineInclusionRepository,
  InclusionItemData,
  InclusionItemRecord,
  InclusionItemRepository,
} from '../domain/inclusion-item.js';

type Row = Prisma.InclusionItemGetPayload<object>;

const toRecord = (row: Row): InclusionItemRecord => ({
  id: row.id,
  label: row.label,
  icon: row.icon,
  suggestedType: row.suggestedType,
  isActive: row.isActive,
  updatedAt: row.updatedAt,
});

@Injectable()
export class PrismaInclusionItemRepository implements InclusionItemRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list({
    search,
    isActive,
    skip,
    take,
  }: CatalogListFilter): Promise<CatalogPage<InclusionItemRecord>> {
    const where: Prisma.InclusionItemWhereInput = {
      ...(search ? { label: { contains: search } } : {}),
      ...(isActive === undefined ? {} : { isActive }),
    };
    const [rows, totalItems] = await this.prisma.$transaction([
      this.prisma.inclusionItem.findMany({ where, orderBy: { label: 'asc' }, skip, take }),
      this.prisma.inclusionItem.count({ where }),
    ]);
    return { items: rows.map(toRecord), totalItems };
  }

  async listActive(): Promise<InclusionItemRecord[]> {
    const rows = await this.prisma.inclusionItem.findMany({
      where: { isActive: true },
      orderBy: { label: 'asc' },
    });
    return rows.map(toRecord);
  }

  async findById(id: string): Promise<InclusionItemRecord | null> {
    const row = await this.prisma.inclusionItem.findUnique({ where: { id } });
    return row ? toRecord(row) : null;
  }

  async findManyByIds(ids: readonly string[]): Promise<InclusionItemRecord[]> {
    if (ids.length === 0) return [];
    const rows = await this.prisma.inclusionItem.findMany({ where: { id: { in: [...ids] } } });
    return rows.map(toRecord);
  }

  async findByLabel(label: string): Promise<InclusionItemRecord | null> {
    const row = await this.prisma.inclusionItem.findFirst({ where: { label } });
    return row ? toRecord(row) : null;
  }

  create(data: InclusionItemData): Promise<InclusionItemRecord> {
    return this.prisma.inclusionItem.create({ data }).then(toRecord, translatePrismaError);
  }

  update(id: string, data: InclusionItemData): Promise<InclusionItemRecord> {
    return this.prisma.inclusionItem
      .update({ where: { id }, data })
      .then(toRecord, translatePrismaError);
  }

  async setActive(id: string, isActive: boolean): Promise<InclusionItemRecord> {
    return toRecord(await this.prisma.inclusionItem.update({ where: { id }, data: { isActive } }));
  }

  async delete(id: string): Promise<void> {
    await this.prisma.inclusionItem.delete({ where: { id } }).catch(translatePrismaError);
  }
}

@Injectable()
export class PrismaCruiseLineInclusionRepository implements CruiseLineInclusionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listByCruiseLine(cruiseLineId: string): Promise<CruiseLineInclusionData[]> {
    const rows = await this.prisma.cruiseLineInclusionDefault.findMany({
      where: { cruiseLineId },
      orderBy: { sortOrder: 'asc' },
    });
    return rows.map((row) => ({
      inclusionItemId: row.inclusionItemId,
      kind: row.kind,
      detail: row.detail,
    }));
  }

  async replace(cruiseLineId: string, items: readonly CruiseLineInclusionData[]): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.cruiseLineInclusionDefault.deleteMany({ where: { cruiseLineId } }),
      this.prisma.cruiseLineInclusionDefault.createMany({
        data: items.map((item, sortOrder) => ({ ...item, cruiseLineId, sortOrder })),
      }),
    ]);
  }
}
