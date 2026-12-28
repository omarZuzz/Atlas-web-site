import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { UsageProvider } from '../../../shared/usage/usage-registry.js';
import type { CatalogEntity } from '../../catalogs/domain/catalog-usage.js';

/**
 * HU-CRU-01 a HU-CRU-07: cuántos paquetes (incluidos los de la Papelera) usan cada registro de
 * catálogo, contando solo en tablas de `packages`.
 */
@Injectable()
export class PrismaPackagesCatalogUsageProvider implements UsageProvider<CatalogEntity> {
  constructor(private readonly prisma: PrismaService) {}

  countUsages(entity: CatalogEntity, id: string): Promise<number> {
    switch (entity) {
      case 'ship':
        return this.prisma.package.count({ where: { shipId: id } });
      case 'cancellation_policy':
        return this.prisma.package.count({ where: { cancellationPolicyId: id } });
      case 'cabin_category':
        return this.prisma.package.count({ where: { fares: { some: { cabinCategoryId: id } } } });
      case 'port':
        return this.prisma.package.count({
          where: { OR: [{ departurePortId: id }, { itineraryDays: { some: { portId: id } } }] },
        });
      case 'inclusion_item':
        return this.prisma.package.count({
          where: { inclusions: { some: { inclusionItemId: id } } },
        });
      case 'highlight_card':
        return this.prisma.package.count({
          where: { highlights: { some: { highlightCardId: id } } },
        });
    }
  }
}
