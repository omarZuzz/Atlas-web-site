import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { MediaUsage, MediaUsageProvider } from '../../media/domain/media-ports.js';

/** Máximo de lugares por tabla en el mensaje: suficiente para que el usuario sepa dónde buscar. */
const TAKE = 10;

/** HU-CRU-50 · criterio 5: dónde usan los catálogos un archivo (solo tablas de `catalogs`). */
@Injectable()
export class PrismaCatalogsMediaUsageProvider implements MediaUsageProvider {
  constructor(private readonly prisma: PrismaService) {}

  async findUsages(mediaId: string): Promise<MediaUsage[]> {
    const name = { select: { name: true } } as const;
    const [cruiseLines, shipImages, cabins, portImages, airlines, hotels, cards] =
      await Promise.all([
        this.prisma.cruiseLine.findMany({ where: { logoMediaId: mediaId }, ...name, take: TAKE }),
        this.prisma.shipImage.findMany({
          where: { mediaId },
          select: { ship: name },
          take: TAKE,
        }),
        this.prisma.cabinCategory.findMany({
          where: { mediaId },
          select: { name: true, ship: name },
          take: TAKE,
        }),
        this.prisma.portImage.findMany({
          where: { mediaId },
          select: { port: name },
          take: TAKE,
        }),
        this.prisma.airline.findMany({ where: { logoMediaId: mediaId }, ...name, take: TAKE }),
        this.prisma.hotel.findMany({ where: { mediaId }, ...name, take: TAKE }),
        this.prisma.highlightCard.findMany({
          where: { mediaId },
          select: { title: true },
          take: TAKE,
        }),
      ]);
    return [
      ...cruiseLines.map((row) => `Naviera «${row.name}» (logo)`),
      ...shipImages.map((row) => `Barco «${row.ship.name}» (galería)`),
      ...cabins.map((row) => `Cabina «${row.name}» del barco «${row.ship.name}»`),
      ...portImages.map((row) => `Puerto «${row.port.name}» (galería)`),
      ...airlines.map((row) => `Aerolínea «${row.name}» (logo)`),
      ...hotels.map((row) => `Hotel «${row.name}»`),
      ...cards.map((row) => `Tarjeta destacada «${row.title}»`),
    ].map((label) => ({ label }));
  }
}
