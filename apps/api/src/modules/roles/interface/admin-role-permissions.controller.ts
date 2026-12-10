import { Body, Controller, Get, Header, Put, Req } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { RoleName } from '@atlas/shared';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator.js';
import { Roles } from '../../../shared/decorators/roles.decorator.js';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import { ListRolePermissionsUseCase } from '../application/list-role-permissions.use-case.js';
import { UpdateRolePermissionsUseCase } from '../application/update-role-permissions.use-case.js';
import { RolePermissionsMatrixDto } from './role-permissions-response.dto.js';
import { UpdateRolePermissionsDto } from './update-role-permissions.dto.js';

/**
 * HU-CRU-51 · Permisos del módulo por rol (D-21). Solo el Administrador: no existe una clave de
 * permiso para administrar roles, así que se protege con @Roles(ADMIN).
 */
@ApiTags('admin-roles')
@Roles(RoleName.ADMIN)
@Controller('admin/roles/permissions')
export class AdminRolePermissionsController {
  constructor(
    private readonly listRolePermissions: ListRolePermissionsUseCase,
    private readonly updateRolePermissions: UpdateRolePermissionsUseCase,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: RolePermissionsMatrixDto })
  list(): Promise<RolePermissionsMatrixDto> {
    return this.listRolePermissions.execute();
  }

  /** Devuelve la matriz actualizada para que la pantalla quede al día. */
  @Put()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: RolePermissionsMatrixDto })
  update(
    @Body() dto: UpdateRolePermissionsDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<RolePermissionsMatrixDto> {
    return this.updateRolePermissions.execute({
      role: dto.role,
      permissions: dto.permissions,
      actorId: user.id,
      ip: request.ip ?? null,
      userAgent: request.get('user-agent') ?? null,
    });
  }
}
