import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { MediaUsage, MediaUsageProvider } from '../../media/domain/media-ports.js';

const TAKE = 10;

const PACKAGE_MEDIA_FIELDS = [
  ['coverMediaId', 'portada'],
  ['pdfMediaId', 'PDF'],
  ['routeMapMediaId', 'mapa de ruta'],
  ['routeMapMobileMediaId', 'mapa de ruta móvil'],
] as const;

/** HU-CRU-50 · criterio 5: dónde usan los paquetes un archivo (incluye los de la Papelera). */
@Injectable()
export class PrismaPackagesMediaUsageProvider implements MediaUsageProvider {
  constructor(private readonly prisma: PrismaService) {}

  async findUsages(mediaId: string): Promise<MediaUsage[]> {
    const [packages, days] = await Promise.all([
      this.prisma.package.findMany({
        where: { OR: PACKAGE_MEDIA_FIELDS.map(([field]) => ({ [field]: mediaId })) },
        select: {
          title: true,
          coverMediaId: true,
          pdfMediaId: true,
          routeMapMediaId: true,
          routeMapMobileMediaId: true,
        },
        take: TAKE,
      }),
      this.prisma.packageItineraryDay.findMany({
        where: { imageOverrideMediaId: mediaId },
        select: { dayNumber: true, package: { select: { title: true } } },
        take: TAKE,
      }),
    ]);
    return [
      ...packages.flatMap((pkg) =>
        PACKAGE_MEDIA_FIELDS.filter(([field]) => pkg[field] === mediaId).map(
          ([, what]) => `Paquete «${pkg.title}» (${what})`,
        ),
      ),
      ...days.map((day) => `Paquete «${day.package.title}», día ${day.dayNumber} (imagen)`),
    ].map((label) => ({ label }));
  }
}
