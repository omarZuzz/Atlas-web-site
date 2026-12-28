import { Injectable } from '@nestjs/common';
import type { CatalogListFilter, CatalogPage } from '../../../shared/catalog/catalog-list.js';
import { translatePrismaError } from '../../../shared/prisma/prisma-errors.js';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type {
  SpecialEventData,
  SpecialEventRecord,
  SpecialEventRepository,
} from '../domain/special-event.js';

/** Los más próximos primero; los que no tienen fecha, al final. */
const ORDER = [{ startsAt: 'desc' as const }, { name: 'asc' as const }];

@Injectable()
export class PrismaSpecialEventRepository implements SpecialEventRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list({
    search,
    isActive,
    skip,
    take,
  }: CatalogListFilter): Promise<CatalogPage<SpecialEventRecord>> {
    const where = {
      ...(search ? { OR: [{ name: { contains: search } }, { slug: { contains: search } }] } : {}),
      ...(isActive === undefined ? {} : { isActive }),
    };
    const [items, totalItems] = await this.prisma.$transaction([
      this.prisma.specialEvent.findMany({ where, orderBy: ORDER, skip, take }),
      this.prisma.specialEvent.count({ where }),
    ]);
    return { items, totalItems };
  }

  listSelectable(now: Date): Promise<SpecialEventRecord[]> {
    return this.prisma.specialEvent.findMany({
      where: { isActive: true, OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
      orderBy: [{ startsAt: 'asc' }, { name: 'asc' }],
    });
  }

  findById(id: string): Promise<SpecialEventRecord | null> {
    return this.prisma.specialEvent.findUnique({ where: { id } });
  }

  async slugTaken(slug: string, excludeId?: string): Promise<boolean> {
    const other = await this.prisma.specialEvent.findFirst({
      where: { slug, ...(excludeId ? { NOT: { id: excludeId } } : {}) },
      select: { id: true },
    });
    return other !== null;
  }

  create(data: SpecialEventData): Promise<SpecialEventRecord> {
    return this.prisma.specialEvent.create({ data }).catch(translatePrismaError);
  }

  update(id: string, data: SpecialEventData): Promise<SpecialEventRecord> {
    return this.prisma.specialEvent.update({ where: { id }, data }).catch(translatePrismaError);
  }

  setActive(id: string, isActive: boolean): Promise<SpecialEventRecord> {
    return this.prisma.specialEvent.update({ where: { id }, data: { isActive } });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.specialEvent.delete({ where: { id } }).catch(translatePrismaError);
  }
}
