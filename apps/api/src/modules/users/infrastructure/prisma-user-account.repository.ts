import { Injectable } from '@nestjs/common';
import { ROLE_NAMES, type RoleName, UserStatus } from '@atlas/shared';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { UserAccount, UserAccountRepository } from '../domain/user-account.js';

const ACCOUNT_SELECT = {
  id: true,
  email: true,
  name: true,
  status: true,
  passwordHash: true,
  mustChangePassword: true,
  twoFactorEnabled: true,
  // user_roles es tabla de este módulo; de `roles` solo se lee el nombre del rol asignado.
  roles: { select: { role: { select: { name: true } } } },
} as const;

type AccountRecord = {
  id: string;
  email: string;
  name: string;
  status: UserStatus;
  passwordHash: string;
  mustChangePassword: boolean;
  twoFactorEnabled: boolean;
  roles: { role: { name: string } }[];
};

const isRoleName = (value: string): value is RoleName => (ROLE_NAMES as string[]).includes(value);

const toAccount = (record: AccountRecord): UserAccount => ({
  id: record.id,
  email: record.email,
  name: record.name,
  status: record.status,
  passwordHash: record.passwordHash,
  mustChangePassword: record.mustChangePassword,
  twoFactorEnabled: record.twoFactorEnabled,
  roles: record.roles.map(({ role }) => role.name).filter(isRoleName),
});

@Injectable()
export class PrismaUserAccountRepository implements UserAccountRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmail(email: string): Promise<UserAccount | null> {
    const record = await this.prisma.user.findUnique({ where: { email }, select: ACCOUNT_SELECT });
    return record ? toAccount(record) : null;
  }

  async findById(id: string): Promise<UserAccount | null> {
    const record = await this.prisma.user.findUnique({ where: { id }, select: ACCOUNT_SELECT });
    return record ? toAccount(record) : null;
  }

  async recordLogin(id: string, at: Date): Promise<void> {
    await this.prisma.user.update({ where: { id }, data: { lastLoginAt: at } });
  }

  async changePassword(id: string, passwordHash: string): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: { passwordHash, mustChangePassword: false },
    });
  }

  async findActiveIdsByRole(role: RoleName): Promise<string[]> {
    const records = await this.prisma.user.findMany({
      where: { status: UserStatus.ACTIVE, roles: { some: { role: { name: role } } } },
      select: { id: true },
      orderBy: { createdAt: 'asc' },
    });
    return records.map(({ id }) => id);
  }

  async namesByIds(ids: readonly string[]): Promise<Map<string, string>> {
    if (ids.length === 0) return new Map();
    const records = await this.prisma.user.findMany({
      where: { id: { in: [...new Set(ids)] } },
      select: { id: true, name: true },
    });
    return new Map(records.map((record) => [record.id, record.name]));
  }
}
