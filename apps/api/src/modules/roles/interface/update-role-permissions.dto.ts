import { ApiProperty } from '@nestjs/swagger';
import { ArrayUnique, IsArray, IsIn } from 'class-validator';
import {
  PERMISSION_KEYS,
  ROLE_NAMES,
  type PermissionKey,
  type RoleName,
  type UpdateRolePermissionsInput,
} from '@atlas/shared';

/** PUT /admin/roles/permissions · reemplaza los permisos del módulo de un rol. */
export class UpdateRolePermissionsDto implements UpdateRolePermissionsInput {
  @ApiProperty({ enum: ROLE_NAMES, example: 'AGENTE' })
  @IsIn(ROLE_NAMES, { message: 'El rol no es válido.' })
  role!: RoleName;

  @ApiProperty({ enum: PERMISSION_KEYS, isArray: true, example: ['packages.view'] })
  @IsArray({ message: 'Los permisos deben venir en una lista.' })
  @ArrayUnique({ message: 'Hay permisos repetidos.' })
  @IsIn(PERMISSION_KEYS, { each: true, message: 'Hay un permiso que no existe.' })
  permissions!: PermissionKey[];
}
