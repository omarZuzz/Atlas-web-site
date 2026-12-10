import { Injectable } from '@nestjs/common';
import type { PermissionKey } from '@atlas/shared';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import { RolePermissionsService } from '../../roles/application/role-permissions.service.js';

export interface SessionProfile {
  user: AuthenticatedUser;
  /** HU-CRU-51: permisos vigentes de sus roles, para que el panel oculte lo que no puede hacer. */
  permissions: PermissionKey[];
}

/** GET /admin/auth/me · datos de la sesión actual con los permisos leídos en esta petición. */
@Injectable()
export class GetSessionProfileUseCase {
  constructor(private readonly rolePermissions: RolePermissionsService) {}

  async execute(user: AuthenticatedUser): Promise<SessionProfile> {
    return { user, permissions: await this.rolePermissions.permissionsOf(user.roles) };
  }
}
