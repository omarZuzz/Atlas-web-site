import { Inject, Injectable } from '@nestjs/common';
import { isPermissionKey, type PermissionKey, type RoleName } from '@atlas/shared';
import {
  ROLE_PERMISSION_REPOSITORY,
  type RolePermissionRepository,
} from '../domain/role-permission.repository.js';

/**
 * Servicio público del módulo roles: la única vía para que otros módulos (auth, el guard de
 * permisos) conozcan los permisos de un usuario sin consultar `permissions` ni `role_permissions`.
 * Lee la base en cada llamada, para que un cambio de permisos aplique en la siguiente petición
 * (HU-CRU-51 · criterio 3).
 */
@Injectable()
export class RolePermissionsService {
  constructor(
    @Inject(ROLE_PERMISSION_REPOSITORY) private readonly repository: RolePermissionRepository,
  ) {}

  async permissionsOf(roles: readonly RoleName[]): Promise<PermissionKey[]> {
    if (roles.length === 0) return [];
    const keys = await this.repository.findKeysForRoles(roles);
    // Las claves que ya no existen en el sistema (p. ej. packages.approve, D-19) se ignoran.
    return keys.filter(isPermissionKey).sort();
  }
}
