import { Injectable } from '@nestjs/common';
import type { CruiseType } from '@atlas/shared';
import type { CatalogPage } from '../../../shared/catalog/catalog-list.js';
import { translatePrismaError } from '../../../shared/prisma/prisma-errors.js';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import type { ShipData, ShipListFilter, ShipRecord, ShipRepository } from '../domain/ship.js';
import { decimalToString } from './prisma-decimal.js';

const include = {
  cruiseLine: { select: { name: true, isActive: true } },
  images: { select: { mediaId: true, isCover: true }, orderBy: { sortOrder: 'asc' } },
  _count: { select: { cabinCategories: { where: { isActive: true } } } },
} as const satisfies Prisma.ShipInclude;
type Row = Prisma.ShipGetPayload<{ include: typeof include }>;

const toRecord = (row: Row): ShipRecord => ({
  id: row.id,
  cruiseLineId: row.cruiseLineId,
  cruiseLineName: row.cruiseLine.name,
  cruiseLineActive: row.cruiseLine.isActive,
  name: row.name,
  description: row.description,
  videoUrl: row.videoUrl,
  yearBuilt: row.yearBuilt,
  yearRenovated: row.yearRenovated,
  cruiseType: row.cruiseType,
  tonnage: row.tonnage,
  maxPassengers: row.maxPassengers,
  totalCabins: row.totalCabins,
  crew: row.crew,
  lengthFt: decimalToString(row.lengthFt),
  beamFt: decimalToString(row.beamFt),
  flag: row.flag,
  spaceRatio: row.spaceRatio,
  isActive: row.isActive,
  images: row.images.map((image) => ({ mediaId: image.mediaId, isCover: image.isCover })),
  activeCabinCategoryCount: row._count.cabinCategories,
  updatedAt: row.updatedAt,
});

/** Columnas que se escriben; `space_ratio` la calcula MySQL y nunca va aquí. */
const columns = ({ images: _images, ...data }: ShipData) => data;

const galleryRows = (images: ShipData['images']) =>
  images.map((image, index) => ({
    mediaId: image.mediaId,
    isCover: image.isCover,
    sortOrder: index,
  }));

@Injectable()
export class PrismaShipRepository implements ShipRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list({
    search,
    isActive,
    cruiseLineId,
    skip,
    take,
  }: ShipListFilter): Promise<CatalogPage<ShipRecord>> {
    const where: Prisma.ShipWhereInput = {
      ...(search ? { name: { contains: search } } : {}),
      ...(isActive === undefined ? {} : { isActive }),
      ...(cruiseLineId ? { cruiseLineId } : {}),
    };
    const [rows, totalItems] = await this.prisma.$transaction([
      this.prisma.ship.findMany({
        where,
        include,
        orderBy: [{ cruiseLine: { name: 'asc' } }, { name: 'asc' }],
        skip,
        take,
      }),
      this.prisma.ship.count({ where }),
    ]);
    return { items: rows.map(toRecord), totalItems };
  }

  async listSelectable(cruiseLineId?: string): Promise<ShipRecord[]> {
    const rows = await this.prisma.ship.findMany({
      where: {
        isActive: true,
        cruiseLine: { isActive: true },
        cabinCategories: { some: { isActive: true } },
        ...(cruiseLineId ? { cruiseLineId } : {}),
      },
      include,
      orderBy: { name: 'asc' },
    });
    return rows.map(toRecord);
  }

  async idsByCruiseLine(cruiseLineId: string): Promise<string[]> {
    const rows = await this.prisma.ship.findMany({ where: { cruiseLineId }, select: { id: true } });
    return rows.map((row) => row.id);
  }

  async idsByCruiseType(cruiseType: CruiseType): Promise<string[]> {
    const rows = await this.prisma.ship.findMany({ where: { cruiseType }, select: { id: true } });
    return rows.map((row) => row.id);
  }

  async findById(id: string): Promise<ShipRecord | null> {
    const row = await this.prisma.ship.findUnique({ where: { id }, include });
    return row ? toRecord(row) : null;
  }

  async nameTaken(cruiseLineId: string, name: string, excludeId?: string): Promise<boolean> {
    const count = await this.prisma.ship.count({
      where: { cruiseLineId, name, ...(excludeId ? { NOT: { id: excludeId } } : {}) },
    });
    return count > 0;
  }

  create(data: ShipData): Promise<ShipRecord> {
    return this.prisma.ship
      .create({
        data: { ...columns(data), images: { create: galleryRows(data.images) } },
        include,
      })
      .then(toRecord, translatePrismaError);
  }

  /** La ficha y la galería se guardan juntas o no se guardan. */
  update(id: string, data: ShipData): Promise<ShipRecord> {
    return this.prisma
      .$transaction(async (tx) => {
        await tx.shipImage.deleteMany({ where: { shipId: id } });
        return tx.ship.update({
          where: { id },
          data: { ...columns(data), images: { create: galleryRows(data.images) } },
          include,
        });
      })
      .then(toRecord, translatePrismaError);
  }

  async setActive(id: string, isActive: boolean): Promise<ShipRecord> {
    return toRecord(await this.prisma.ship.update({ where: { id }, data: { isActive }, include }));
  }

  async delete(id: string): Promise<void> {
    await this.prisma.ship.delete({ where: { id } }).catch(translatePrismaError);
  }
}
