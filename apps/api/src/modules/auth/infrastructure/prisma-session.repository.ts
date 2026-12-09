import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { Session, SessionRepository } from '../domain/session.js';

@Injectable()
export class PrismaSessionRepository implements SessionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(session: Session): Promise<void> {
    await this.prisma.session.create({
      data: {
        ...session,
        ip: session.ip?.slice(0, 64) ?? null,
        userAgent: session.userAgent?.slice(0, 512) ?? null,
      },
    });
  }

  async findById(id: string): Promise<Session | null> {
    const record = await this.prisma.session.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        ip: true,
        userAgent: true,
        remember: true,
        idleTimeout: true,
        lastSeenAt: true,
        expiresAt: true,
        revokedAt: true,
      },
    });
    return record;
  }

  async touch(id: string, at: Date): Promise<void> {
    await this.prisma.session.update({ where: { id }, data: { lastSeenAt: at } });
  }

  async revoke(id: string, at: Date): Promise<void> {
    await this.prisma.session.updateMany({
      where: { id, revokedAt: null },
      data: { revokedAt: at },
    });
  }

  async revokeOthers(userId: string, keepId: string, at: Date): Promise<void> {
    await this.prisma.session.updateMany({
      where: { userId, revokedAt: null, id: { not: keepId } },
      data: { revokedAt: at },
    });
  }
}
