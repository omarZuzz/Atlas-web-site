import { Injectable } from '@nestjs/common';
import { GENERAL_TEMPLATE_NAME } from '@atlas/shared';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type {
  ConditionTemplateRecord,
  ConditionTemplateRepository,
} from '../domain/condition-template.js';

const select = { id: true, body: true, updatedAt: true } as const;
/** D-44: la general es la fila sin naviera; si hubiera más de una, manda la más antigua. */
const general = { cruiseLineId: null } as const;

@Injectable()
export class PrismaConditionTemplateRepository implements ConditionTemplateRepository {
  constructor(private readonly prisma: PrismaService) {}

  findGeneral(): Promise<ConditionTemplateRecord | null> {
    return this.prisma.conditionTemplate.findFirst({
      where: general,
      orderBy: { createdAt: 'asc' },
      select,
    });
  }

  async saveGeneral(body: string): Promise<ConditionTemplateRecord> {
    const current = await this.findGeneral();
    if (current) {
      return this.prisma.conditionTemplate.update({
        where: { id: current.id },
        data: { body, isActive: true },
        select,
      });
    }
    return this.prisma.conditionTemplate.create({
      data: { name: GENERAL_TEMPLATE_NAME, body, isActive: true },
      select,
    });
  }
}
