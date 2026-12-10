import { Inject, Injectable } from '@nestjs/common';
import {
  isPermissionKey,
  LOCKED_PERMISSION_ROLES,
  PERMISSION_DESCRIPTIONS,
  PERMISSION_KEYS,
  ROLE_NAMES,
  type RolePermissionsMatrix,
} from '@atlas/shared';
import {
  ROLE_PERMISSION_REPOSITORY,
  type RolePermissionRepository,
} from '../domain/role-permission.repository.js';

/** HU-CRU-51 · Matriz de permisos por rol para la pantalla de roles. */
@Injectable()
export class ListRolePermissionsUseCase {
  constructor(
    @Inject(ROLE_PERMISSION_REPOSITORY) private readonly repository: RolePermissionRepository,
  ) {}

  async execute(): Promise<RolePermissionsMatrix> {
    const roles = await this.repository.listRoles();
    const order = (name: string) => ROLE_NAMES.indexOf(name as (typeof ROLE_NAMES)[number]);

    return {
      permissions: PERMISSION_KEYS.map((key) => ({
        key,
        description: PERMISSION_DESCRIPTIONS[key],
      })),
      roles: [...roles]
        .sort((a, b) => order(a.name) - order(b.name))
        .map((role) => ({
          name: role.name,
          description: role.description,
          locked: LOCKED_PERMISSION_ROLES.includes(role.name),
          permissions: role.permissionKeys.filter(isPermissionKey).sort(),
        })),
    };
  }
}
