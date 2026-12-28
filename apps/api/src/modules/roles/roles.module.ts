import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module.js';
import { ListRolePermissionsUseCase } from './application/list-role-permissions.use-case.js';
import { RolePermissionsService } from './application/role-permissions.service.js';
import { UpdateRolePermissionsUseCase } from './application/update-role-permissions.use-case.js';
import { ROLE_PERMISSION_REPOSITORY } from './domain/role-permission.repository.js';
import { PrismaRolePermissionRepository } from './infrastructure/prisma-role-permission.repository.js';
import { AdminRolePermissionsController } from './interface/admin-role-permissions.controller.js';
import { PermissionsGuard } from './interface/permissions.guard.js';

/**
 * Módulo roles. Ver README.md.
 * Exporta `RolePermissionsService` (permisos de un usuario) y `PermissionsGuard`, que AppModule
 * registra como guard global.
 */
@Module({
  imports: [AuditModule],
  controllers: [AdminRolePermissionsController],
  providers: [
    RolePermissionsService,
    ListRolePermissionsUseCase,
    UpdateRolePermissionsUseCase,
    PermissionsGuard,
    { provide: ROLE_PERMISSION_REPOSITORY, useClass: PrismaRolePermissionRepository },
  ],
  exports: [RolePermissionsService, PermissionsGuard],
})
export class RolesModule {}
