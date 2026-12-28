import { Injectable } from '@nestjs/common';
import type { CatalogListFilter, CatalogPage } from '../../../shared/catalog/catalog-list.js';
import { translatePrismaError } from '../../../shared/prisma/prisma-errors.js';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import type {
  CruiseLineData,
  CruiseLineRecord,
  CruiseLineRepository,
} from '../domain/cruise-line.js';
import { decimalToString } from './prisma-decimal.js';

const include = { _count: { select: { ships: true } } } as const;
type Row = Prisma.CruiseLineGetPayload<{ include: typeof include }>;

const toRecord = (row: Row): CruiseLineRecord => ({
  id: row.id,
  name: row.name,
  logoMediaId: row.logoMediaId,
  tipsPrepaidPerNightUsd: decimalToString(row.tipsPrepaidPerNightUsd),
  tipsOnboardPerNightUsd: decimalToString(row.tipsOnboardPerNightUsd),
  tipsNotes: row.tipsNotes,
  isActive: row.isActive,
  shipCount: row._count.ships,
  updatedAt: row.updatedAt,
});

@Injectable()
export class PrismaCruiseLineRepository implements CruiseLineRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list({
    search,
    isActive,
    skip,
    take,
  }: CatalogListFilter): Promise<CatalogPage<CruiseLineRecord>> {
    const where = {
      ...(search ? { name: { contains: search } } : {}),
      ...(isActive === undefined ? {} : { isActive }),
    };
    const [rows, totalItems] = await this.prisma.$transaction([
      this.prisma.cruiseLine.findMany({ where, include, orderBy: { name: 'asc' }, skip, take }),
      this.prisma.cruiseLine.count({ where }),
    ]);
    return { items: rows.map(toRecord), totalItems };
  }

  async listActive(): Promise<CruiseLineRecord[]> {
    const rows = await this.prisma.cruiseLine.findMany({
      where: { isActive: true },
      include,
      orderBy: { name: 'asc' },
    });
    return rows.map(toRecord);
  }

  async findById(id: string): Promise<CruiseLineRecord | null> {
    const row = await this.prisma.cruiseLine.findUnique({ where: { id }, include });
    return row ? toRecord(row) : null;
  }

  async nameTaken(name: string, excludeId?: string): Promise<boolean> {
    const count = await this.prisma.cruiseLine.count({
      where: { name, ...(excludeId ? { NOT: { id: excludeId } } : {}) },
    });
    return count > 0;
  }

  create(data: CruiseLineData): Promise<CruiseLineRecord> {
    return this.prisma.cruiseLine.create({ data, include }).then(toRecord, translatePrismaError);
  }

  update(id: string, data: CruiseLineData): Promise<CruiseLineRecord> {
    return this.prisma.cruiseLine
      .update({ where: { id }, data, include })
      .then(toRecord, translatePrismaError);
  }

  async setActive(id: string, isActive: boolean): Promise<CruiseLineRecord> {
    return toRecord(
      await this.prisma.cruiseLine.update({ where: { id }, data: { isActive }, include }),
    );
  }

  async delete(id: string): Promise<void> {
    await this.prisma.cruiseLine.delete({ where: { id } }).catch(translatePrismaError);
  }
}
