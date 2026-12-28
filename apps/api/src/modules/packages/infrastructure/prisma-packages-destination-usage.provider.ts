import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { UsageProvider } from '../../../shared/usage/usage-registry.js';
import type { DestinationEntity } from '../../destinations/domain/destination-usage.js';

/** HU-CRU-09 · criterio 1: cuántos paquetes (incluidos los de la Papelera) usan una región o evento. */
@Injectable()
export class PrismaPackagesDestinationUsageProvider implements UsageProvider<DestinationEntity> {
  constructor(private readonly prisma: PrismaService) {}

  countUsages(entity: DestinationEntity, id: string): Promise<number> {
    return this.prisma.package.count({
      where: entity === 'region' ? { regionId: id } : { specialEventId: id },
    });
  }
}
