import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { hasAnyPermission, type PermissionKey } from '@atlas/shared';
import { REQUIRED_PERMISSIONS_KEY } from '../../../shared/decorators/require-permission.decorator.js';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import { RolePermissionsService } from '../application/role-permissions.service.js';
import { ROLE_MESSAGES } from '../application/role-messages.js';

/**
 * Guard global de permisos (HU-CRU-51, RNF-CRU-01). Va después del RolesGuard.
 * Solo actúa en endpoints con @RequirePermission(): lee los permisos de los roles del usuario
 * en cada petición, así que un cambio de permisos aplica sin cerrar sesión. Sin permiso: 403.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly rolePermissions: RolePermissionsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<PermissionKey[] | undefined>(
      REQUIRED_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required || required.length === 0) return true;

    const user = context.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>().user;
    if (!user) throw new ForbiddenException(ROLE_MESSAGES.forbidden);

    const granted = await this.rolePermissions.permissionsOf(user.roles);
    if (!hasAnyPermission(granted, required)) {
      throw new ForbiddenException(ROLE_MESSAGES.forbidden);
    }
    return true;
  }
}
