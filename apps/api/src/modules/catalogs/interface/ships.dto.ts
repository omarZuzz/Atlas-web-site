import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  CABIN_SIZE_PATTERN,
  CRUISE_TYPES,
  MEASURE_PATTERN,
  SHIP_FIRST_YEAR,
  SHIP_GALLERY,
  VIDEO_URL_PATTERN,
  type CruiseType,
  type SaveCabinCategoryRequest,
  type SaveShipRequest,
} from '@atlas/shared';
import { CatalogListQueryDto, Trim } from '../../../shared/catalog/catalog.dto.js';

const NAME_MAX = 120;
const CABIN_NAME_MAX = 80;
const FLAG_MAX = 80;
const VIDEO_MAX = 500;
/** Holgura sobre el máximo visible: el texto llega antes de sanear (D-38). */
const DESCRIPTION_RAW_MAX = 20_000;
const CABIN_DESCRIPTION_MAX = 2_000;
/** `INT UNSIGNED` de MySQL. */
const UINT_MAX = 4_294_967_295;
/** `SMALLINT UNSIGNED` de MySQL; el tope real del año lo pone el caso de uso (año en curso). */
const YEAR_MAX = 9_999;

const isPresent = (_: unknown, value: unknown) => value !== null && value !== undefined;
const measureMessage = (field: string) =>
  `${field}: escribe un número mayor o igual a 0, con hasta 2 decimales.`;

export class ShipListQueryDto extends CatalogListQueryDto {
  @ApiPropertyOptional({ description: 'Solo los barcos de esta naviera.' })
  @IsOptional()
  @IsString()
  @MaxLength(191)
  cruiseLineId?: string;
}

export class ShipOptionsQueryDto {
  @ApiPropertyOptional({ description: 'Solo los barcos de esta naviera.' })
  @IsOptional()
  @IsString()
  @MaxLength(191)
  cruiseLineId?: string;
}

export class ShipImageDto {
  @ApiProperty({ description: 'Archivo de la biblioteca con perfil `photo`.' })
  @IsString({ message: 'Cada foto de la galería debe ser un archivo de la biblioteca.' })
  @IsNotEmpty({ message: 'Cada foto de la galería debe ser un archivo de la biblioteca.' })
  mediaId!: string;

  @ApiProperty()
  @IsBoolean({ message: 'Indica si la foto es la portada.' })
  isCover!: boolean;
}

export class SaveShipDto implements SaveShipRequest {
  @ApiProperty()
  @IsString({ message: 'Elige la naviera.' })
  @IsNotEmpty({ message: 'Elige la naviera.' })
  cruiseLineId!: string;

  @ApiProperty({ maxLength: NAME_MAX, example: 'MSC Meraviglia' })
  @Trim()
  @IsString({ message: 'El nombre debe ser texto.' })
  @IsNotEmpty({ message: 'Escribe el nombre del barco.' })
  @MaxLength(NAME_MAX, { message: `El nombre admite hasta ${NAME_MAX} caracteres.` })
  name!: string;

  @ApiProperty({ description: 'Texto plano en párrafos; hasta 1.500 caracteres visibles.' })
  @IsString({ message: 'La descripción debe ser texto.' })
  @IsNotEmpty({ message: 'Escribe la descripción del barco.' })
  @MaxLength(DESCRIPTION_RAW_MAX, { message: 'La descripción es demasiado larga.' })
  description!: string;

  @ApiProperty({ type: String, nullable: true, example: 'https://www.youtube.com/watch?v=abc123' })
  @ValidateIf(isPresent)
  @MaxLength(VIDEO_MAX, { message: `El enlace del video admite hasta ${VIDEO_MAX} caracteres.` })
  @Matches(VIDEO_URL_PATTERN, { message: 'El video debe ser un enlace de YouTube o Vimeo.' })
  videoUrl: string | null = null;

  @ApiProperty({ minimum: SHIP_FIRST_YEAR, example: 2017 })
  @Type(() => Number)
  @IsInt({ message: 'El año de construcción debe ser un número entero.' })
  @Min(SHIP_FIRST_YEAR, {
    message: `El año de construcción debe ser ${SHIP_FIRST_YEAR} o posterior.`,
  })
  @Max(YEAR_MAX)
  yearBuilt!: number;

  @ApiProperty({ type: Number, nullable: true, example: 2023 })
  @ValidateIf(isPresent)
  @Type(() => Number)
  @IsInt({ message: 'El año de renovación debe ser un número entero.' })
  @Min(SHIP_FIRST_YEAR, {
    message: `El año de renovación debe ser ${SHIP_FIRST_YEAR} o posterior.`,
  })
  @Max(YEAR_MAX)
  yearRenovated: number | null = null;

  @ApiProperty({ enum: CRUISE_TYPES, default: 'MARITIME', description: 'D-86' })
  @IsIn(CRUISE_TYPES, { message: 'Elige si el barco es marítimo o fluvial.' })
  cruiseType: CruiseType = 'MARITIME';

  @ApiProperty({
    type: Number,
    nullable: true,
    minimum: 1,
    example: 155_873,
    description: 'Obligatorio en los barcos marítimos (D-86).',
  })
  @ValidateIf(isPresent)
  @Type(() => Number)
  @IsInt({ message: 'El tonelaje debe ser un número entero.' })
  @Min(1, { message: 'El tonelaje debe ser mayor que 0.' })
  @Max(UINT_MAX)
  tonnage: number | null = null;

  @ApiProperty({ minimum: 1, example: 4_100 })
  @Type(() => Number)
  @IsInt({ message: 'La capacidad de pasajeros debe ser un número entero.' })
  @Min(1, { message: 'La capacidad de pasajeros debe ser mayor que 0.' })
  @Max(UINT_MAX)
  maxPassengers!: number;

  @ApiProperty({ type: Number, nullable: true })
  @ValidateIf(isPresent)
  @Type(() => Number)
  @IsInt({ message: 'El total de cabinas debe ser un número entero.' })
  @Min(1, { message: 'El total de cabinas debe ser mayor que 0.' })
  @Max(UINT_MAX)
  totalCabins: number | null = null;

  @ApiProperty({ type: Number, nullable: true })
  @ValidateIf(isPresent)
  @Type(() => Number)
  @IsInt({ message: 'La tripulación debe ser un número entero.' })
  @Min(1, { message: 'La tripulación debe ser mayor que 0.' })
  @Max(UINT_MAX)
  crew: number | null = null;

  @ApiProperty({ type: String, nullable: true, example: '1036.00' })
  @ValidateIf(isPresent)
  @Matches(MEASURE_PATTERN, { message: measureMessage('Eslora (pies)') })
  lengthFt: string | null = null;

  @ApiProperty({ type: String, nullable: true, example: '141.00' })
  @ValidateIf(isPresent)
  @Matches(MEASURE_PATTERN, { message: measureMessage('Manga (pies)') })
  beamFt: string | null = null;

  @ApiProperty({ type: String, nullable: true, maxLength: FLAG_MAX, example: 'Malta' })
  @IsOptional()
  @IsString({ message: 'La bandera debe ser texto.' })
  @MaxLength(FLAG_MAX, { message: `La bandera admite hasta ${FLAG_MAX} caracteres.` })
  flag: string | null = null;

  @ApiProperty({ type: [ShipImageDto], description: 'En el orden de la galería.' })
  @ArrayMaxSize(SHIP_GALLERY.max * 2, { message: 'La galería tiene demasiadas fotos.' })
  @ValidateNested({ each: true })
  @Type(() => ShipImageDto)
  images!: ShipImageDto[];
}

export class SaveCabinCategoryDto implements SaveCabinCategoryRequest {
  @ApiProperty({ maxLength: CABIN_NAME_MAX, example: 'Balcón' })
  @Trim()
  @IsString({ message: 'El nombre debe ser texto.' })
  @IsNotEmpty({ message: 'Escribe el nombre de la categoría.' })
  @MaxLength(CABIN_NAME_MAX, { message: `El nombre admite hasta ${CABIN_NAME_MAX} caracteres.` })
  name!: string;

  @ApiProperty({ type: String, nullable: true, maxLength: CABIN_DESCRIPTION_MAX })
  @IsOptional()
  @IsString({ message: 'La descripción debe ser texto.' })
  @MaxLength(CABIN_DESCRIPTION_MAX, {
    message: `La descripción admite hasta ${CABIN_DESCRIPTION_MAX} caracteres.`,
  })
  description: string | null = null;

  @ApiProperty({ type: String, nullable: true, example: '12.00' })
  @ValidateIf(isPresent)
  @Matches(CABIN_SIZE_PATTERN, { message: measureMessage('Tamaño mínimo (m²)') })
  sizeMinM2: string | null = null;

  @ApiProperty({ type: String, nullable: true, example: '18.00' })
  @ValidateIf(isPresent)
  @Matches(CABIN_SIZE_PATTERN, { message: measureMessage('Tamaño máximo (m²)') })
  sizeMaxM2: string | null = null;

  @ApiProperty({ type: String, nullable: true, description: 'Foto (perfil `photo`).' })
  @ValidateIf(isPresent)
  @IsString({ message: 'La foto debe ser un archivo de la biblioteca.' })
  @IsNotEmpty({ message: 'La foto debe ser un archivo de la biblioteca.' })
  mediaId: string | null = null;
}
