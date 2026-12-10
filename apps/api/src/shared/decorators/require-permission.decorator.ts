import { SetMetadata } from '@nestjs/common';
import type { PermissionKey } from '@atlas/shared';

export const REQUIRED_PERMISSIONS_KEY = 'requiredPermissions';

/**
 * HU-CRU-51 · Exige al menos uno de los permisos indicados (igual que @Roles(), D-19).
 * Lo evalúa el PermissionsGuard global, que lee los permisos del rol en cada petición.
 * Convive con @Roles(): si un endpoint tiene los dos, debe cumplir ambos.
 */
export const RequirePermission = (
  ...permissions: [PermissionKey, ...PermissionKey[]]
): MethodDecorator & ClassDecorator => SetMetadata(REQUIRED_PERMISSIONS_KEY, permissions);
