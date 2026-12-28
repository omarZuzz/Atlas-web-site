import { Injectable } from '@nestjs/common';
import { MEDIA_MIME_TYPES, type MediaMimeType } from '@atlas/shared';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { MediaFile, MediaRepository, NewMediaFile } from '../domain/media-file.js';

type MediaRecord = Omit<MediaFile, 'mimeType'> & { mimeType: string };

const toMimeType = (value: string): MediaMimeType => {
  if ((MEDIA_MIME_TYPES as readonly string[]).includes(value)) return value as MediaMimeType;
  throw new Error(`Tipo de archivo desconocido en media_files: ${value}`);
};

const toEntity = (record: MediaRecord): MediaFile => ({
  ...record,
  mimeType: toMimeType(record.mimeType),
});

@Injectable()
export class PrismaMediaRepository implements MediaRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: NewMediaFile): Promise<MediaFile> {
    return toEntity(await this.prisma.mediaFile.create({ data }));
  }

  async findManyByIds(ids: readonly string[]): Promise<MediaFile[]> {
    if (ids.length === 0) return [];
    const records = await this.prisma.mediaFile.findMany({ where: { id: { in: [...ids] } } });
    return records.map(toEntity);
  }

  async findById(id: string): Promise<MediaFile | null> {
    const record = await this.prisma.mediaFile.findUnique({ where: { id } });
    return record ? toEntity(record) : null;
  }

  async findByStorageKey(storageKey: string): Promise<MediaFile | null> {
    const record = await this.prisma.mediaFile.findUnique({ where: { storageKey } });
    return record ? toEntity(record) : null;
  }

  async list(query: {
    search?: string;
    mimeTypes?: readonly MediaMimeType[];
    skip: number;
    take: number;
  }): Promise<{ items: MediaFile[]; totalItems: number }> {
    const where = {
      ...(query.search
        ? {
            OR: [
              { originalName: { contains: query.search } },
              { altText: { contains: query.search } },
            ],
          }
        : {}),
      ...(query.mimeTypes ? { mimeType: { in: [...query.mimeTypes] } } : {}),
    };
    const [records, totalItems] = await this.prisma.$transaction([
      this.prisma.mediaFile.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: query.skip,
        take: query.take,
      }),
      this.prisma.mediaFile.count({ where }),
    ]);
    return { items: records.map(toEntity), totalItems };
  }

  async updateAltText(id: string, altText: string | null): Promise<MediaFile> {
    return toEntity(await this.prisma.mediaFile.update({ where: { id }, data: { altText } }));
  }

  async delete(id: string): Promise<void> {
    await this.prisma.mediaFile.delete({ where: { id } });
  }
}
