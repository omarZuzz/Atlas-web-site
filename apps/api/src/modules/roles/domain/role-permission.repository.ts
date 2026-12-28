import type { RoleName } from '@atlas/shared';

/** Un rol con las claves de permiso que tiene asignadas (incluye claves que ya no se usan). */
export interface RoleWithPermissions {
  name: RoleName;
  description: string | null;
  permissionKeys: string[];
}

export interface PermissionDefinition {
  key: string;
  description: string;
}

export interface RolePermissionRepository {
  /** Claves de permiso de todos los roles indicados, sin repetir. */
  findKeysForRoles(roles: readonly RoleName[]): Promise<string[]>;
  listRoles(): Promise<RoleWithPermissions[]>;
  findRole(role: RoleName): Promise<RoleWithPermissions | null>;
  /**
   * Reemplaza, en una sola transacción, los permisos de `managedKeys` del rol por `keys`.
   * Crea en `permissions` las claves que falten. No toca permisos fuera de `managedKeys`.
   */
  replaceRolePermissions(
    role: RoleName,
    keys: readonly string[],
    managed: readonly PermissionDefinition[],
  ): Promise<void>;
}

export const ROLE_PERMISSION_REPOSITORY = Symbol('ROLE_PERMISSION_REPOSITORY');
