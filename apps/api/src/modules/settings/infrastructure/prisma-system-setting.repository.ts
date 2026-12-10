import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type {
  SettingValue,
  SystemSetting,
  SystemSettingRepository,
} from '../domain/system-setting.js';

/** `null` en una columna JSON de Prisma se guarda como el valor JSON `null`. */
const toJson = (value: SettingValue): Prisma.InputJsonValue | typeof Prisma.JsonNull =>
  value === null ? Prisma.JsonNull : (value as Prisma.InputJsonValue);

@Injectable()
export class PrismaSystemSettingRepository implements SystemSettingRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findMany(keys: readonly string[]): Promise<SystemSetting[]> {
    const records = await this.prisma.systemSetting.findMany({
      where: { key: { in: [...keys] } },
      select: { key: true, value: true, updatedById: true, updatedAt: true },
    });
    return records.map((record) => ({ ...record, value: record.value as SettingValue }));
  }

  async saveMany(values: Record<string, SettingValue>, updatedById: string | null): Promise<void> {
    await this.prisma.$transaction(
      Object.entries(values).map(([key, value]) =>
        this.prisma.systemSetting.upsert({
          where: { key },
          create: { key, value: toJson(value), updatedById },
          update: { value: toJson(value), updatedById },
        }),
      ),
    );
  }
}
