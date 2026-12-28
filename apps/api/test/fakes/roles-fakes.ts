import { DEFAULT_ROLE_PERMISSIONS, ROLE_NAMES, type RoleName } from '@atlas/shared';
import type {
  PermissionDefinition,
  RolePermissionRepository,
  RoleWithPermissions,
} from '../../src/modules/roles/domain/role-permission.repository.js';

/** Permisos por rol en memoria (sin MySQL). Arranca con la asignación por defecto (D-19). */
export class InMemoryRolePermissions implements RolePermissionRepository {
  readonly assignments = new Map<RoleName, Set<string>>(
    ROLE_NAMES.map((role) => [role, new Set<string>(DEFAULT_ROLE_PERMISSIONS[role])]),
  );
  /** Cuántas veces se leyeron los permisos (para comprobar que se leen en cada petición). */
  reads = 0;

  findKeysForRoles(roles: readonly RoleName[]): Promise<string[]> {
    this.reads += 1;
    const keys = new Set<string>();
    for (const role of roles) for (const key of this.assignments.get(role) ?? []) keys.add(key);
    return Promise.resolve([...keys]);
  }

  listRoles(): Promise<RoleWithPermissions[]> {
    return Promise.resolve(
      [...this.assignments.entries()].map(([name, keys]) => ({
        name,
        description: `Rol ${name}`,
        permissionKeys: [...keys],
      })),
    );
  }

  findRole(role: RoleName): Promise<RoleWithPermissions | null> {
    const keys = this.assignments.get(role);
    return Promise.resolve(
      keys ? { name: role, description: `Rol ${role}`, permissionKeys: [...keys] } : null,
    );
  }

  replaceRolePermissions(
    role: RoleName,
    keys: readonly string[],
    managed: readonly PermissionDefinition[],
  ): Promise<void> {
    const managedKeys = new Set(managed.map(({ key }) => key));
    const kept = [...(this.assignments.get(role) ?? [])].filter((key) => !managedKeys.has(key));
    this.assignments.set(role, new Set([...kept, ...keys]));
    return Promise.resolve();
  }
}
