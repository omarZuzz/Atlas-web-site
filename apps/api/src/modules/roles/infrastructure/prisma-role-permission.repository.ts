import { Injectable } from '@nestjs/common';
import { ROLE_NAMES, type RoleName } from '@atlas/shared';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type {
  PermissionDefinition,
  RolePermissionRepository,
  RoleWithPermissions,
} from '../domain/role-permission.repository.js';

const ROLE_SELECT = {
  name: true,
  description: true,
  permissions: { select: { permission: { select: { key: true } } } },
} as const;

type RoleRecord = {
  name: string;
  description: string | null;
  permissions: { permission: { key: string } }[];
};

const isRoleName = (value: string): value is RoleName => (ROLE_NAMES as string[]).includes(value);

const toRole = (record: RoleRecord & { name: RoleName }): RoleWithPermissions => ({
  name: record.name,
  description: record.description,
  permissionKeys: record.permissions.map(({ permission }) => permission.key),
});

@Injectable()
export class PrismaRolePermissionRepository implements RolePermissionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findKeysForRoles(roles: readonly RoleName[]): Promise<string[]> {
    const rows = await this.prisma.permission.findMany({
      where: { roles: { some: { role: { name: { in: [...roles] } } } } },
      select: { key: true },
    });
    return rows.map((row) => row.key);
  }

  async listRoles(): Promise<RoleWithPermissions[]> {
    const records = await this.prisma.role.findMany({ select: ROLE_SELECT });
    return records
      .filter((record): record is RoleRecord & { name: RoleName } => isRoleName(record.name))
      .map(toRole);
  }

  async findRole(role: RoleName): Promise<RoleWithPermissions | null> {
    const record = await this.prisma.role.findUnique({
      where: { name: role },
      select: ROLE_SELECT,
    });
    return record ? toRole({ ...record, name: role }) : null;
  }

  async replaceRolePermissions(
    role: RoleName,
    keys: readonly string[],
    managed: readonly PermissionDefinition[],
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      // Las claves del sistema existen siempre, aunque el seed no se haya corrido todavía.
      for (const { key, description } of managed) {
        await tx.permission.upsert({ where: { key }, update: {}, create: { key, description } });
      }
      const { id: roleId } = await tx.role.findUniqueOrThrow({
        where: { name: role },
        select: { id: true },
      });
      const managedKeys = managed.map(({ key }) => key);
      const permissions = await tx.permission.findMany({
        where: { key: { in: managedKeys } },
        select: { id: true, key: true },
      });
      const wanted = new Set(keys);

      await tx.rolePermission.deleteMany({
        where: {
          roleId,
          permissionId: { in: permissions.filter((p) => !wanted.has(p.key)).map((p) => p.id) },
        },
      });
      await tx.rolePermission.createMany({
        data: permissions
          .filter((p) => wanted.has(p.key))
          .map((p) => ({ roleId, permissionId: p.id })),
        skipDuplicates: true,
      });
    });
  }
}
