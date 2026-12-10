import { ApiProperty } from '@nestjs/swagger';
import {
  PERMISSION_KEYS,
  ROLE_NAMES,
  type PermissionKey,
  type RoleName,
  type RolePermissionsMatrix,
} from '@atlas/shared';

class PermissionDefinitionDto {
  @ApiProperty({ enum: PERMISSION_KEYS }) key!: PermissionKey;
  @ApiProperty() description!: string;
}

class RolePermissionsDto {
  @ApiProperty({ enum: ROLE_NAMES }) name!: RoleName;
  @ApiProperty({ type: String, nullable: true }) description!: string | null;
  @ApiProperty({ description: 'Sus permisos no se pueden modificar (Administrador).' })
  locked!: boolean;
  @ApiProperty({ enum: PERMISSION_KEYS, isArray: true }) permissions!: PermissionKey[];
}

/** Respuesta de GET y PUT /admin/roles/permissions (rolePermissionsMatrixSchema). */
export class RolePermissionsMatrixDto implements RolePermissionsMatrix {
  @ApiProperty({ type: PermissionDefinitionDto, isArray: true })
  permissions!: PermissionDefinitionDto[];

  @ApiProperty({ type: RolePermissionsDto, isArray: true }) roles!: RolePermissionsDto[];
}
