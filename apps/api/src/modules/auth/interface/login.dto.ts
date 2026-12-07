import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

/** Cuerpo de POST /admin/auth/login (RNF-05: la validación definitiva es esta). */
export class LoginDto {
  @ApiProperty({ example: 'nombre@atlastravel.cl' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString({ message: 'Ingresa tu correo electrónico.' })
  @MaxLength(191, { message: 'El correo es demasiado largo.' })
  @IsEmail({}, { message: 'Revisa el formato del correo.' })
  email!: string;

  @ApiProperty({ format: 'password' })
  @IsString({ message: 'Ingresa tu contraseña.' })
  @IsNotEmpty({ message: 'Ingresa tu contraseña.' })
  @MaxLength(256, { message: 'La contraseña es demasiado larga.' })
  password!: string;

  @ApiPropertyOptional({ default: false, description: 'HU-AUT-05. Se ignora para el rol Admin.' })
  @IsOptional()
  @IsBoolean({ message: 'remember debe ser verdadero o falso.' })
  remember?: boolean;
}
