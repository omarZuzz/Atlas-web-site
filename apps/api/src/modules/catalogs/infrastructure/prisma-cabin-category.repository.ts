import { Injectable } from '@nestjs/common';
import { translatePrismaError } from '../../../shared/prisma/prisma-errors.js';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import type {
  CabinCategoryData,
  CabinCategoryRecord,
  CabinCategoryRepository,
} from '../domain/cabin-category.js';
import { decimalToString } from './prisma-decimal.js';

type Row = Prisma.CabinCategoryGetPayload<object>;

const toRecord = (row: Row): CabinCategoryRecord => ({
  id: row.id,
  shipId: row.shipId,
  name: row.name,
  description: row.description,
  sizeMinM2: decimalToString(row.sizeMinM2),
  sizeMaxM2: decimalToString(row.sizeMaxM2),
  mediaId: row.mediaId,
  sortOrder: row.sortOrder,
  isActive: row.isActive,
  updatedAt: row.updatedAt,
});

@Injectable()
export class PrismaCabinCategoryRepository implements CabinCategoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listByShip(shipId: string): Promise<CabinCategoryRecord[]> {
    const rows = await this.prisma.cabinCategory.findMany({
      where: { shipId },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    return rows.map(toRecord);
  }

  async findById(id: string): Promise<CabinCategoryRecord | null> {
    const row = await this.prisma.cabinCategory.findUnique({ where: { id } });
    return row ? toRecord(row) : null;
  }

  async nameTaken(shipId: string, name: string, excludeId?: string): Promise<boolean> {
    const count = await this.prisma.cabinCategory.count({
      where: { shipId, name, ...(excludeId ? { NOT: { id: excludeId } } : {}) },
    });
    return count > 0;
  }

  async nextSortOrder(shipId: string): Promise<number> {
    const { _max } = await this.prisma.cabinCategory.aggregate({
      where: { shipId },
      _max: { sortOrder: true },
    });
    return (_max.sortOrder ?? -1) + 1;
  }

  create(shipId: string, data: CabinCategoryData, sortOrder: number) {
    return this.prisma.cabinCategory
      .create({ data: { ...data, shipId, sortOrder } })
      .then(toRecord, translatePrismaError);
  }

  update(id: string, data: CabinCategoryData) {
    return this.prisma.cabinCategory
      .update({ where: { id }, data })
      .then(toRecord, translatePrismaError);
  }

  async setActive(id: string, isActive: boolean): Promise<CabinCategoryRecord> {
    return toRecord(await this.prisma.cabinCategory.update({ where: { id }, data: { isActive } }));
  }

  async delete(id: string): Promise<void> {
    await this.prisma.cabinCategory.delete({ where: { id } }).catch(translatePrismaError);
  }

  async reorder(shipId: string, ids: readonly string[]): Promise<void> {
    await this.prisma.$transaction(
      ids.map((id, sortOrder) =>
        this.prisma.cabinCategory.update({ where: { id, shipId }, data: { sortOrder } }),
      ),
    );
  }
}
