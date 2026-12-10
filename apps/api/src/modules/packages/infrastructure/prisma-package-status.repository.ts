import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type {
  PackageStatusRepository,
  PackageStatusSnapshot,
  PackageStatusTransition,
} from '../domain/package-status.repository.js';

@Injectable()
export class PrismaPackageStatusRepository implements PackageStatusRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findForTransition(packageId: string): Promise<PackageStatusSnapshot | null> {
    return this.prisma.package.findUnique({
      where: { id: packageId },
      select: { id: true, slug: true, status: true, saleDeadlineAt: true },
    });
  }

  /** RNF-CRU-14: el estado y su historial se guardan juntos o no se guarda nada. */
  async applyTransition(transition: PackageStatusTransition): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      // La condición sobre el estado actual evita pisar un cambio hecho en paralelo.
      const { count } = await tx.package.updateMany({
        where: { id: transition.packageId, status: transition.from },
        data: { status: transition.to, ...transition.fields },
      });
      if (count === 0) return false;

      await tx.packageStatusChange.create({
        data: {
          packageId: transition.packageId,
          fromStatus: transition.from,
          toStatus: transition.to,
          triggeredBy: transition.triggeredBy,
          userId: transition.userId,
          reason: transition.reason,
          createdAt: transition.at,
        },
      });
      return true;
    });
  }
}
