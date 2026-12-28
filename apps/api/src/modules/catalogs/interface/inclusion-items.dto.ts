import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  INCLUSION_DETAIL_MAX,
  INCLUSION_ICONS,
  INCLUSION_KINDS,
  INCLUSION_LABEL_MAX,
  INCLUSION_SUGGESTED_TYPES,
  type InclusionKind,
  type InclusionSuggestedType,
  type SaveCruiseLineInclusionsRequest,
  type SaveInclusionItemRequest,
} from '@atlas/shared';
import { Trim } from '../../../shared/catalog/catalog.dto.js';

const ITEMS_MAX = 60;

export class SaveInclusionItemDto implements SaveInclusionItemRequest {
  @ApiProperty({ maxLength: INCLUSION_LABEL_MAX, example: 'Tasas portuarias' })
  @Trim()
  @IsString({ message: 'El texto debe ser texto.' })
  @IsNotEmpty({ message: 'Escribe el texto del ítem.' })
  @MaxLength(INCLUSION_LABEL_MAX, {
    message: `El texto admite hasta ${INCLUSION_LABEL_MAX} caracteres.`,
  })
  label!: string;

  @ApiProperty({ type: String, nullable: true, enum: INCLUSION_ICONS })
  @ValidateIf((_, value) => value !== null && value !== undefined && value !== '')
  @IsIn(INCLUSION_ICONS, { message: 'Elige un ícono de la lista.' })
  icon: string | null = null;

  @ApiProperty({ enum: INCLUSION_SUGGESTED_TYPES, default: 'BOTH' })
  @IsOptional()
  @IsIn(INCLUSION_SUGGESTED_TYPES, { message: 'Elige el tipo: Incluye, No incluye o Ambos.' })
  suggestedType: InclusionSuggestedType = 'BOTH';
}

export class CruiseLineInclusionDto {
  @ApiProperty()
  @IsString({ message: 'Cada ítem debe ser uno del catálogo.' })
  @IsNotEmpty({ message: 'Cada ítem debe ser uno del catálogo.' })
  inclusionItemId!: string;

  @ApiProperty({ enum: INCLUSION_KINDS })
  @IsIn(INCLUSION_KINDS, { message: 'Indica si el ítem se incluye o no se incluye.' })
  kind!: InclusionKind;

  @ApiProperty({ type: String, nullable: true, maxLength: INCLUSION_DETAIL_MAX })
  @IsOptional()
  @IsString({ message: 'El detalle debe ser texto.' })
  @MaxLength(INCLUSION_DETAIL_MAX, {
    message: `El detalle admite hasta ${INCLUSION_DETAIL_MAX} caracteres.`,
  })
  detail: string | null = null;
}

export class SaveCruiseLineInclusionsDto implements SaveCruiseLineInclusionsRequest {
  @ApiProperty({ type: [CruiseLineInclusionDto], description: 'En su orden; reemplaza la lista.' })
  @ArrayMaxSize(ITEMS_MAX, { message: `La lista admite hasta ${ITEMS_MAX} ítems.` })
  @ValidateNested({ each: true })
  @Type(() => CruiseLineInclusionDto)
  items!: CruiseLineInclusionDto[];
}
