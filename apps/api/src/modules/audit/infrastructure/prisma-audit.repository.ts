import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { AuditData, AuditEntry, AuditPage, AuditRepository } from '../domain/audit-entry.js';

const toJson = (
  data: AuditData | null | undefined,
): Prisma.InputJsonValue | typeof Prisma.DbNull =>
  data ? (JSON.parse(JSON.stringify(data)) as Prisma.InputJsonObject) : Prisma.DbNull;

const fromJson = (value: Prisma.JsonValue | null): AuditData | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as AuditData)
    : null;

@Injectable()
export class PrismaAuditRepository implements AuditRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(entry: AuditEntry): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        userId: entry.userId,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId ?? null,
        before: toJson(entry.before),
        after: toJson(entry.after),
        ip: entry.ip?.slice(0, 64) ?? null,
        userAgent: entry.userAgent?.slice(0, 512) ?? null,
      },
    });
  }

  async findByEntity(
    entity: string,
    entityId: string,
    { skip, take }: { skip: number; take: number },
  ): Promise<AuditPage> {
    const where = { entity, entityId };
    const [rows, totalItems] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip,
        take,
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return {
      totalItems,
      items: rows.map((row) => ({
        id: row.id,
        userId: row.userId,
        action: row.action,
        entity: row.entity,
        entityId: row.entityId,
        before: fromJson(row.before),
        after: fromJson(row.after),
        ip: row.ip,
        userAgent: row.userAgent,
        createdAt: row.createdAt,
      })),
    };
  }
}
