import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { AuditData, AuditEntry, AuditRepository } from '../domain/audit-entry.js';

const toJson = (
  data: AuditData | null | undefined,
): Prisma.InputJsonValue | typeof Prisma.DbNull =>
  data ? (JSON.parse(JSON.stringify(data)) as Prisma.InputJsonObject) : Prisma.DbNull;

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
}
