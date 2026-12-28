import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { MEDIA_PROFILE_NAMES, type MediaProfile } from '@atlas/shared';
import { PaginationQueryDto } from '../../../shared/pagination/pagination-query.dto.js';

const ALT_TEXT_MAX = 255;

/** Campos de texto del POST multipart /admin/media (el archivo va en `file`). */
export class UploadMediaDto {
  @ApiProperty({
    enum: MEDIA_PROFILE_NAMES,
    description: 'Uso del archivo: fija tipos, peso y dimensiones.',
  })
  @IsIn(MEDIA_PROFILE_NAMES, { message: 'El uso del archivo no es válido.' })
  profile!: MediaProfile;

  @ApiPropertyOptional({ maxLength: ALT_TEXT_MAX })
  @IsOptional()
  @IsString({ message: 'El texto alternativo debe ser texto.' })
  @MaxLength(ALT_TEXT_MAX, {
    message: `El texto alternativo admite hasta ${ALT_TEXT_MAX} caracteres.`,
  })
  altText?: string;
}

export class UpdateMediaDto {
  @ApiProperty({ type: String, nullable: true, maxLength: ALT_TEXT_MAX })
  @IsOptional()
  @IsString({ message: 'El texto alternativo debe ser texto.' })
  @MaxLength(ALT_TEXT_MAX, {
    message: `El texto alternativo admite hasta ${ALT_TEXT_MAX} caracteres.`,
  })
  altText!: string | null;
}

export class ListMediaQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Busca en el nombre original y el texto alternativo.' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({
    enum: MEDIA_PROFILE_NAMES,
    description: 'Solo los tipos que admite ese uso.',
  })
  @IsOptional()
  @IsIn(MEDIA_PROFILE_NAMES, { message: 'El uso del archivo no es válido.' })
  profile?: MediaProfile;
}
