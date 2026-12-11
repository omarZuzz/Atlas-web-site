import { Injectable } from '@nestjs/common';
import type { CatalogListFilter, CatalogPage } from '../../../shared/catalog/catalog-list.js';
import { translatePrismaError } from '../../../shared/prisma/prisma-errors.js';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { RegionData, RegionRecord, RegionRepository } from '../domain/region.js';

const ORDER = [{ sortOrder: 'asc' as const }, { name: 'asc' as const }];

@Injectable()
export class PrismaRegionRepository implements RegionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list({
    search,
    isActive,
    skip,
    take,
  }: CatalogListFilter): Promise<CatalogPage<RegionRecord>> {
    // La intercalación de MySQL compara sin mayúsculas ni tildes.
    const where = {
      ...(search ? { OR: [{ name: { contains: search } }, { slug: { contains: search } }] } : {}),
      ...(isActive === undefined ? {} : { isActive }),
    };
    const [items, totalItems] = await this.prisma.$transaction([
      this.prisma.region.findMany({ where, orderBy: ORDER, skip, take }),
      this.prisma.region.count({ where }),
    ]);
    return { items, totalItems };
  }

  listActive(): Promise<RegionRecord[]> {
    return this.prisma.region.findMany({ where: { isActive: true }, orderBy: ORDER });
  }

  async listIds(): Promise<string[]> {
    const rows = await this.prisma.region.findMany({ select: { id: true } });
    return rows.map((row) => row.id);
  }

  findById(id: string): Promise<RegionRecord | null> {
    return this.prisma.region.findUnique({ where: { id } });
  }

  findBySlug(slug: string): Promise<RegionRecord | null> {
    return this.prisma.region.findUnique({ where: { slug } });
  }

  async findConflict(data: RegionData, excludeId?: string): Promise<'name' | 'slug' | null> {
    const notSelf = excludeId ? { NOT: { id: excludeId } } : {};
    // El nombre primero: es el mensaje más claro cuando chocan los dos.
    const sameName = await this.prisma.region.count({ where: { name: data.name, ...notSelf } });
    if (sameName > 0) return 'name';
    const sameSlug = await this.prisma.region.count({ where: { slug: data.slug, ...notSelf } });
    return sameSlug > 0 ? 'slug' : null;
  }

  async nextSortOrder(): Promise<number> {
    const { _max } = await this.prisma.region.aggregate({ _max: { sortOrder: true } });
    return (_max.sortOrder ?? -1) + 1;
  }

  create(data: RegionData & { sortOrder: number }): Promise<RegionRecord> {
    return this.prisma.region.create({ data }).catch(translatePrismaError);
  }

  update(id: string, data: RegionData): Promise<RegionRecord> {
    return this.prisma.region.update({ where: { id }, data }).catch(translatePrismaError);
  }

  setActive(id: string, isActive: boolean): Promise<RegionRecord> {
    return this.prisma.region.update({ where: { id }, data: { isActive } });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.region.delete({ where: { id } }).catch(translatePrismaError);
  }

  async reorder(ids: readonly string[]): Promise<void> {
    await this.prisma.$transaction(
      ids.map((id, sortOrder) => this.prisma.region.update({ where: { id }, data: { sortOrder } })),
    );
  }
}
