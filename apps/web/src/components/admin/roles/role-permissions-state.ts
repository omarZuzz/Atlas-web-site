import type { PermissionKey, RoleName, RolePermissionsMatrix } from '@atlas/shared';

/** Permisos en edición por rol (solo los roles que se pueden modificar). */
export type RolePermissionsDraft = Partial<Record<RoleName, PermissionKey[]>>;

export const toDraft = (matrix: RolePermissionsMatrix): RolePermissionsDraft =>
  Object.fromEntries(
    matrix.roles.filter((role) => !role.locked).map((role) => [role.name, [...role.permissions]]),
  );

export const togglePermission = (
  draft: RolePermissionsDraft,
  role: RoleName,
  key: PermissionKey,
): RolePermissionsDraft => {
  const current = draft[role];
  if (!current) return draft; // rol bloqueado o inexistente
  return {
    ...draft,
    [role]: current.includes(key) ? current.filter((value) => value !== key) : [...current, key],
  };
};

const sameSet = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((value) => b.includes(value));

/** Roles cuyo borrador difiere de lo guardado, con la lista a enviar a la API. */
export const changedRoles = (
  matrix: RolePermissionsMatrix,
  draft: RolePermissionsDraft,
): { role: RoleName; permissions: PermissionKey[] }[] =>
  matrix.roles.flatMap((role) => {
    const edited = draft[role.name];
    if (role.locked || !edited || sameSet(edited, role.permissions)) return [];
    return [{ role: role.name, permissions: [...edited].sort() }];
  });
