import {
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  isPermissionKey,
  LOCKED_PERMISSION_ROLES,
  PERMISSION_DESCRIPTIONS,
  PERMISSION_KEYS,
  type PermissionKey,
  type RoleName,
  type RolePermissionsMatrix,
} from '@atlas/shared';
import { AuditService } from '../../audit/application/audit.service.js';
import {
  ROLE_PERMISSION_REPOSITORY,
  type RolePermissionRepository,
} from '../domain/role-permission.repository.js';
import { ListRolePermissionsUseCase } from './list-role-permissions.use-case.js';
import { ROLE_MESSAGES } from './role-messages.js';

export interface UpdateRolePermissionsCommand {
  role: RoleName;
  permissions: PermissionKey[];
  actorId: string;
  ip: string | null;
  userAgent: string | null;
}

/**
 * HU-CRU-51 · criterios 3 y 4: cambia los permisos del módulo de un rol. El cambio aplica en la
 * siguiente petición del usuario (el guard lee la base cada vez) y queda en la auditoría.
 * D-21: los roles bloqueados (Administrador) no se modifican. Devuelve la matriz actualizada.
 */
@Injectable()
export class UpdateRolePermissionsUseCase {
  constructor(
    @Inject(ROLE_PERMISSION_REPOSITORY) private readonly repository: RolePermissionRepository,
    private readonly audit: AuditService,
    private readonly listRolePermissions: ListRolePermissionsUseCase,
  ) {}

  async execute(command: UpdateRolePermissionsCommand): Promise<RolePermissionsMatrix> {
    if (LOCKED_PERMISSION_ROLES.includes(command.role)) {
      throw new UnprocessableEntityException(ROLE_MESSAGES.lockedRole);
    }
    const current = await this.repository.findRole(command.role);
    if (!current) throw new NotFoundException(ROLE_MESSAGES.roleNotFound);

    const before = current.permissionKeys.filter(isPermissionKey).sort();
    const after = [...new Set(command.permissions)].sort();
    if (before.join() === after.join()) return this.listRolePermissions.execute();

    await this.repository.replaceRolePermissions(
      command.role,
      after,
      PERMISSION_KEYS.map((key) => ({ key, description: PERMISSION_DESCRIPTIONS[key] })),
    );
    await this.audit.record({
      userId: command.actorId,
      action: 'role.permissions.update',
      entity: 'role',
      entityId: command.role,
      before: { permissions: before },
      after: { permissions: after },
      ip: command.ip,
      userAgent: command.userAgent,
    });
    return this.listRolePermissions.execute();
  }
}
