import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import {
  COUNTRY_CODES,
  HTTP_URL_PATTERN,
  PORT_DESCRIPTION_MAX,
  PORT_GALLERY,
  PORT_MAP_URL_MAX,
  PORT_NAME_MAX,
  type SavePortRequest,
} from '@atlas/shared';
import { Trim } from '../../../shared/catalog/catalog.dto.js';

/** Código de país en mayúsculas antes de validar contra la lista ISO. */
export const UpperCase = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  );

export class PortSuggestQueryDto {
  @ApiPropertyOptional({ description: 'Parte del nombre, sin distinguir mayúsculas ni tildes.' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class SavePortDto implements SavePortRequest {
  @ApiProperty({ maxLength: PORT_NAME_MAX, example: 'Livorno (Florencia/Pisa)' })
  @Trim()
  @IsString({ message: 'El nombre debe ser texto.' })
  @IsNotEmpty({ message: 'Escribe el nombre del puerto.' })
  @MaxLength(PORT_NAME_MAX, { message: `El nombre admite hasta ${PORT_NAME_MAX} caracteres.` })
  name!: string;

  @ApiProperty({ example: 'IT', description: 'ISO 3166-1 alfa-2.' })
  @UpperCase()
  @IsIn(COUNTRY_CODES, { message: 'Elige el país de la lista.' })
  countryCode!: string;

  @ApiProperty({ type: String, nullable: true, maxLength: PORT_DESCRIPTION_MAX })
  @IsOptional()
  @IsString({ message: 'La descripción debe ser texto.' })
  @MaxLength(PORT_DESCRIPTION_MAX, {
    message: `La descripción corta admite hasta ${PORT_DESCRIPTION_MAX} caracteres.`,
  })
  shortDescription: string | null = null;

  @ApiProperty({ type: String, nullable: true, example: 'https://maps.app.goo.gl/abc' })
  @ValidateIf((_, value) => value !== null && value !== undefined && value !== '')
  @MaxLength(PORT_MAP_URL_MAX, {
    message: `El enlace al mapa admite hasta ${PORT_MAP_URL_MAX} caracteres.`,
  })
  @Matches(HTTP_URL_PATTERN, { message: 'El enlace al mapa debe ser una URL (https://…).' })
  mapUrl: string | null = null;

  @ApiProperty({ type: [String], description: 'Fotos (perfil `photo`), en el orden del carrusel.' })
  @ArrayMaxSize(PORT_GALLERY.max * 2, { message: 'El carrusel tiene demasiadas imágenes.' })
  @IsString({ each: true, message: 'Cada imagen debe ser un archivo de la biblioteca.' })
  mediaIds!: string[];
}
