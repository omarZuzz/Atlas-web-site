import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

/**
 * Cuerpo de POST /admin/auth/change-password (HU-PWD-02, HU-PWD-03).
 * Aquí solo se valida la forma; la política de contraseñas (HU-PWD-04) la aplica el caso de uso.
 */
export class ChangePasswordDto {
  @ApiPropertyOptional({
    format: 'password',
    description: 'Obligatoria salvo en el cambio forzado del primer ingreso.',
  })
  @IsOptional()
  @IsString({ message: 'Ingresa tu contraseña actual.' })
  @MaxLength(256, { message: 'La contraseña es demasiado larga.' })
  currentPassword?: string;

  @ApiProperty({ format: 'password' })
  @IsString({ message: 'Ingresa la nueva contraseña.' })
  @IsNotEmpty({ message: 'Ingresa la nueva contraseña.' })
  @MaxLength(256, { message: 'La contraseña es demasiado larga.' })
  newPassword!: string;
}
