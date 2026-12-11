import { Injectable } from '@nestjs/common';
import { translatePrismaError } from '../../../shared/prisma/prisma-errors.js';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type {
  HighlightCardData,
  HighlightCardRecord,
  HighlightCardRepository,
} from '../domain/highlight-card.js';

const select = {
  id: true,
  mediaId: true,
  title: true,
  description: true,
  isLibrary: true,
} as const;

@Injectable()
export class PrismaHighlightCardRepository implements HighlightCardRepository {
  constructor(private readonly prisma: PrismaService) {}

  listLibrary(search: string | undefined, take: number): Promise<HighlightCardRecord[]> {
    return this.prisma.highlightCard.findMany({
      where: { isLibrary: true, ...(search ? { title: { contains: search } } : {}) },
      select,
      orderBy: { title: 'asc' },
      take,
    });
  }

  findById(id: string): Promise<HighlightCardRecord | null> {
    return this.prisma.highlightCard.findUnique({ where: { id }, select });
  }

  findManyByIds(ids: readonly string[]): Promise<HighlightCardRecord[]> {
    return this.prisma.highlightCard.findMany({ where: { id: { in: [...ids] } }, select });
  }

  create(data: HighlightCardData): Promise<HighlightCardRecord> {
    return this.prisma.highlightCard.create({ data, select }).catch(translatePrismaError);
  }

  update(id: string, data: HighlightCardData): Promise<HighlightCardRecord> {
    return this.prisma.highlightCard
      .update({ where: { id }, data, select })
      .catch(translatePrismaError);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.highlightCard.delete({ where: { id } }).catch(translatePrismaError);
  }
}
