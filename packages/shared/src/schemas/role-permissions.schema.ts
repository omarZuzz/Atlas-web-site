import { z } from 'zod';
import { ROLE_NAMES } from '../enums/role.enum.js';
import { PERMISSION_KEYS } from '../policies/permissions.js';

/** GET y PUT /admin/roles/permissions · HU-CRU-51: matriz de permisos por rol. */
export const rolePermissionsMatrixSchema = z.object({
  permissions: z.array(
    z.object({
      key: z.enum(PERMISSION_KEYS),
      description: z.string(),
    }),
  ),
  roles: z.array(
    z.object({
      name: z.enum(ROLE_NAMES),
      description: z.string().nullable(),
      /** D-21: sus permisos no se pueden modificar. */
      locked: z.boolean(),
      permissions: z.array(z.enum(PERMISSION_KEYS)),
    }),
  ),
});

export type RolePermissionsMatrix = z.infer<typeof rolePermissionsMatrixSchema>;

/** Cuerpo de PUT /admin/roles/permissions. */
export const updateRolePermissionsSchema = z.object({
  role: z.enum(ROLE_NAMES),
  permissions: z.array(z.enum(PERMISSION_KEYS)),
});

export type UpdateRolePermissionsInput = z.infer<typeof updateRolePermissionsSchema>;
