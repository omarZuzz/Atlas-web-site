import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { LoginAttempt, LoginAttemptRepository } from '../domain/login-attempt.js';

@Injectable()
export class PrismaLoginAttemptRepository implements LoginAttemptRepository {
  constructor(private readonly prisma: PrismaService) {}

  async record(attempt: LoginAttempt): Promise<void> {
    await this.prisma.loginAttempt.create({
      data: {
        ...attempt,
        email: attempt.email.slice(0, 191),
        ip: attempt.ip?.slice(0, 64) ?? null,
        userAgent: attempt.userAgent?.slice(0, 512) ?? null,
      },
    });
  }

  async findRecentFailures(email: string, since: Date): Promise<Date[]> {
    const lastSuccess = await this.prisma.loginAttempt.findFirst({
      where: { email, success: true, createdAt: { gte: since } },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    const failures = await this.prisma.loginAttempt.findMany({
      where: {
        email,
        success: false,
        reason: 'invalid_credentials',
        createdAt: lastSuccess ? { gt: lastSuccess.createdAt } : { gte: since },
      },
      select: { createdAt: true },
    });
    return failures.map(({ createdAt }) => createdAt);
  }
}
