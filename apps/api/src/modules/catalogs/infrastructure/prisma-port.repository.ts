import { Injectable } from '@nestjs/common';
import type { CatalogListFilter, CatalogPage } from '../../../shared/catalog/catalog-list.js';
import { translatePrismaError } from '../../../shared/prisma/prisma-errors.js';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import type { PortData, PortRecord, PortRepository } from '../domain/port.js';

const include = {
  images: { select: { mediaId: true }, orderBy: { sortOrder: 'asc' } },
} as const satisfies Prisma.PortInclude;
type Row = Prisma.PortGetPayload<{ include: typeof include }>;

const toRecord = (row: Row): PortRecord => ({
  id: row.id,
  name: row.name,
  countryCode: row.countryCode,
  shortDescription: row.shortDescription,
  mapUrl: row.mapUrl,
  mediaIds: row.images.map((image) => image.mediaId),
  isActive: row.isActive,
  updatedAt: row.updatedAt,
});

const columns = ({ mediaIds: _mediaIds, ...data }: PortData) => data;
const imageRows = (mediaIds: string[]) =>
  mediaIds.map((mediaId, sortOrder) => ({ mediaId, sortOrder }));

@Injectable()
export class PrismaPortRepository implements PortRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list({
    search,
    isActive,
    skip,
    take,
  }: CatalogListFilter): Promise<CatalogPage<PortRecord>> {
    const where: Prisma.PortWhereInput = {
      ...(search ? { name: { contains: search } } : {}),
      ...(isActive === undefined ? {} : { isActive }),
    };
    const [rows, totalItems] = await this.prisma.$transaction([
      this.prisma.port.findMany({ where, include, orderBy: { name: 'asc' }, skip, take }),
      this.prisma.port.count({ where }),
    ]);
    return { items: rows.map(toRecord), totalItems };
  }

  async suggest(search: string | undefined, take: number): Promise<PortRecord[]> {
    const rows = await this.prisma.port.findMany({
      where: { isActive: true, ...(search ? { name: { contains: search } } : {}) },
      include,
      orderBy: { name: 'asc' },
      take,
    });
    return rows.map(toRecord);
  }

  async findById(id: string): Promise<PortRecord | null> {
    const row = await this.prisma.port.findUnique({ where: { id }, include });
    return row ? toRecord(row) : null;
  }

  async findByNameAndCountry(name: string, countryCode: string): Promise<PortRecord | null> {
    const row = await this.prisma.port.findFirst({ where: { name, countryCode }, include });
    return row ? toRecord(row) : null;
  }

  create(data: PortData): Promise<PortRecord> {
    return this.prisma.port
      .create({ data: { ...columns(data), images: { create: imageRows(data.mediaIds) } }, include })
      .then(toRecord, translatePrismaError);
  }

  /** La ficha y el carrusel se guardan juntos o no se guardan. */
  update(id: string, data: PortData): Promise<PortRecord> {
    return this.prisma
      .$transaction(async (tx) => {
        await tx.portImage.deleteMany({ where: { portId: id } });
        return tx.port.update({
          where: { id },
          data: { ...columns(data), images: { create: imageRows(data.mediaIds) } },
          include,
        });
      })
      .then(toRecord, translatePrismaError);
  }

  async setActive(id: string, isActive: boolean): Promise<PortRecord> {
    return toRecord(await this.prisma.port.update({ where: { id }, data: { isActive }, include }));
  }

  async delete(id: string): Promise<void> {
    await this.prisma.port.delete({ where: { id } }).catch(translatePrismaError);
  }
}
