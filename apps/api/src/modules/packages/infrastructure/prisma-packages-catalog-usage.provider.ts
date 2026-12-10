import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { UsageProvider } from '../../../shared/usage/usage-registry.js';
import type { CatalogEntity } from '../../catalogs/domain/catalog-usage.js';

/**
 * HU-CRU-01 a HU-CRU-03: cuántos paquetes (incluidos los de la Papelera) usan un barco, una
 * categoría de cabina (en sus tarifas) o una política de cancelación.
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
    }
  }
}
