import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import {
  HIGHLIGHT_DESCRIPTION_MAX,
  HIGHLIGHT_TITLE_MAX,
  type HighlightCard,
  type HighlightCardListResponse,
  type MediaFile,
  type SaveHighlightCardRequest,
} from '@atlas/shared';
import { Trim } from '../../../shared/catalog/catalog.dto.js';

export class HighlightLibraryQueryDto {
  @ApiPropertyOptional({ description: 'Parte del título.' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class SaveHighlightCardDto implements SaveHighlightCardRequest {
  @ApiProperty({ description: 'Archivo de la biblioteca con perfil `square` (mín. 400 × 400 px).' })
  @IsString({ message: 'Elige la imagen de la tarjeta.' })
  @IsNotEmpty({ message: 'Elige la imagen de la tarjeta.' })
  mediaId!: string;

  @ApiProperty({ maxLength: HIGHLIGHT_TITLE_MAX, example: 'Playas paradisíacas' })
  @Trim()
  @IsString({ message: 'El título debe ser texto.' })
  @IsNotEmpty({ message: 'Escribe el título de la tarjeta.' })
  @MaxLength(HIGHLIGHT_TITLE_MAX, {
    message: `El título admite hasta ${HIGHLIGHT_TITLE_MAX} caracteres.`,
  })
  title!: string;

  @ApiProperty({ type: String, nullable: true, maxLength: HIGHLIGHT_DESCRIPTION_MAX })
  @ValidateIf((_, value) => value !== null)
  @IsString({ message: 'La descripción debe ser texto.' })
  @MaxLength(HIGHLIGHT_DESCRIPTION_MAX, {
    message: `La descripción admite hasta ${HIGHLIGHT_DESCRIPTION_MAX} caracteres.`,
  })
  description!: string | null;

  @ApiProperty({ description: 'Reutilizable en otros paquetes.' })
  @IsBoolean({ message: 'Indica si la tarjeta queda en la biblioteca.' })
  isLibrary!: boolean;
}

export class HighlightCardDto implements HighlightCard {
  @ApiProperty() id!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ type: String, nullable: true }) description!: string | null;
  @ApiProperty() isLibrary!: boolean;
  @ApiProperty({ type: Object, nullable: true }) image!: MediaFile | null;
  @ApiProperty({ description: 'Paquetes que la usan.' }) usageCount!: number;
}

export class HighlightCardListResponseDto implements HighlightCardListResponse {
  @ApiProperty({ type: [HighlightCardDto] }) data!: HighlightCardDto[];
}
