import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsDateString,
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
  BUSINESS_DATE_PATTERN,
  DEPARTURE_CAPACITY_MAX,
  DEPARTURE_STATUSES,
  FARE_OCCUPANCY,
  FARE_VARIANT_NAME_MAX,
  HTTP_URL_PATTERN,
  PACKAGE_DATE_MODES,
  PACKAGE_DEPARTURES_MAX,
  PACKAGE_FARES_MAX,
  USD_AMOUNT_PATTERN,
  type DepartureStatus,
  type PackageDateMode,
  type SavePackageDeparturesRequest,
  type SavePackageFaresRequest,
  PACKAGE_BADGE_LABEL_MAX,
  PACKAGE_BADGES_MAX,
  PACKAGE_DAYS_MAX,
  PACKAGE_DESCRIPTION_MAX,
  PACKAGE_META_DESCRIPTION_MAX,
  PACKAGE_META_TITLE_MAX,
  PACKAGE_NIGHTS,
  PACKAGE_PDF_URL_MAX,
  PACKAGE_SLUG_MAX,
  PACKAGE_SUMMARY_MAX,
  PACKAGE_TITLE_MAX,
  type CreatePackageRequest,
  type SavePackageGeneralRequest,
} from '@atlas/shared';
import { Trim } from '../../../shared/catalog/catalog.dto.js';
import { PaginationQueryDto } from '../../../shared/pagination/pagination-query.dto.js';

const ID_MAX = 191;
/** Margen para lo que quita el saneador; el límite real se mide tras sanear. */
const DESCRIPTION_RAW_MAX = PACKAGE_DESCRIPTION_MAX * 2;

const OCCUPANCY_MESSAGE = `Las personas por cabina deben ser de ${FARE_OCCUPANCY.min} a ${FARE_OCCUPANCY.max}.`;
const NIGHTS_MESSAGE = `Las noches deben ser un número entero de ${PACKAGE_NIGHTS.min} a ${PACKAGE_NIGHTS.max}.`;

class PackageCoreFields {
  @ApiProperty()
  @IsString({ message: 'Elige el barco.' })
  @IsNotEmpty({ message: 'Elige el barco.' })
  @MaxLength(ID_MAX)
  shipId!: string;

  @ApiProperty({ maxLength: PACKAGE_TITLE_MAX, example: 'MSC Meraviglia – Caribe y Bahamas' })
  @Trim()
  @IsString({ message: 'El título debe ser texto.' })
  @IsNotEmpty({ message: 'Escribe el título del paquete.' })
  @MaxLength(PACKAGE_TITLE_MAX, {
    message: `El título admite hasta ${PACKAGE_TITLE_MAX} caracteres.`,
  })
  title!: string;

  @ApiProperty()
  @IsString({ message: 'Elige la región.' })
  @IsNotEmpty({ message: 'Elige la región.' })
  @MaxLength(ID_MAX)
  regionId!: string;

  @ApiProperty()
  @IsString({ message: 'Elige el puerto de salida.' })
  @IsNotEmpty({ message: 'Elige el puerto de salida.' })
  @MaxLength(ID_MAX)
  departurePortId!: string;
}

/** D-47: barco, título, región, puerto de salida y noches. */
export class CreatePackageDto extends PackageCoreFields implements CreatePackageRequest {
  @ApiProperty({ minimum: PACKAGE_NIGHTS.min, maximum: PACKAGE_NIGHTS.max, example: 7 })
  @Type(() => Number)
  @IsInt({ message: NIGHTS_MESSAGE })
  @Min(PACKAGE_NIGHTS.min, { message: NIGHTS_MESSAGE })
  @Max(PACKAGE_NIGHTS.max, { message: NIGHTS_MESSAGE })
  durationNights!: number;
}

export class SavePackageGeneralDto extends PackageCoreFields implements SavePackageGeneralRequest {
  @ApiProperty({ description: 'El `updatedAt` leído; si cambió, 409.' })
  @IsDateString({}, { message: 'Falta la fecha de la última edición (updatedAt).' })
  updatedAt!: string;

  @ApiProperty({ maxLength: PACKAGE_SLUG_MAX })
  @Trim()
  @IsString({ message: 'El slug debe ser texto.' })
  @IsNotEmpty({ message: 'Escribe el slug.' })
  @MaxLength(PACKAGE_SLUG_MAX, { message: `El slug admite hasta ${PACKAGE_SLUG_MAX} caracteres.` })
  slug!: string;

  @ApiProperty({ maxLength: PACKAGE_SUMMARY_MAX })
  @IsString({ message: 'El resumen debe ser texto.' })
  @MaxLength(PACKAGE_SUMMARY_MAX, {
    message: `El resumen admite hasta ${PACKAGE_SUMMARY_MAX} caracteres.`,
  })
  summary!: string;

  @ApiProperty({ description: 'Texto plano: párrafos y viñetas con "- " (D-46).' })
  @IsString({ message: 'La descripción debe ser texto.' })
  @MaxLength(DESCRIPTION_RAW_MAX, { message: 'La descripción es demasiado larga.' })
  description!: string;

  @ApiProperty({ type: String, nullable: true })
  @ValidateIf((_, value) => value !== null && value !== undefined && value !== '')
  @IsString()
  @MaxLength(ID_MAX)
  specialEventId!: string | null;

  @ApiProperty({ minimum: 1, maximum: PACKAGE_DAYS_MAX })
  @Type(() => Number)
  @IsInt({ message: `Los días deben ser un número entero de 1 a ${PACKAGE_DAYS_MAX}.` })
  @Min(1, { message: `Los días deben ser un número entero de 1 a ${PACKAGE_DAYS_MAX}.` })
  @Max(PACKAGE_DAYS_MAX, {
    message: `Los días deben ser un número entero de 1 a ${PACKAGE_DAYS_MAX}.`,
  })
  durationDays!: number;

  @ApiProperty({ minimum: PACKAGE_NIGHTS.min, maximum: PACKAGE_NIGHTS.max })
  @Type(() => Number)
  @IsInt({ message: NIGHTS_MESSAGE })
  @Min(PACKAGE_NIGHTS.min, { message: NIGHTS_MESSAGE })
  @Max(PACKAGE_NIGHTS.max, { message: NIGHTS_MESSAGE })
  durationNights!: number;

  @ApiProperty({ type: String, nullable: true, description: 'Vacía = portada del barco.' })
  @ValidateIf((_, value) => value !== null && value !== undefined && value !== '')
  @IsString()
  @MaxLength(ID_MAX)
  coverMediaId!: string | null;

  @ApiProperty({ type: String, nullable: true })
  @ValidateIf((_, value) => value !== null && value !== undefined && value !== '')
  @IsString()
  @MaxLength(ID_MAX)
  pdfMediaId!: string | null;

  @ApiProperty({ type: String, nullable: true, maxLength: PACKAGE_PDF_URL_MAX })
  @ValidateIf((_, value) => value !== null && value !== undefined && value !== '')
  @IsString()
  @MaxLength(PACKAGE_PDF_URL_MAX, {
    message: `El enlace al PDF admite hasta ${PACKAGE_PDF_URL_MAX} caracteres.`,
  })
  @Matches(HTTP_URL_PATTERN, { message: 'El enlace al PDF debe ser una URL (https://…).' })
  pdfUrl!: string | null;

  @ApiProperty({ type: [String], maxItems: PACKAGE_BADGES_MAX })
  @IsArray({ message: 'Las etiquetas deben ser una lista.' })
  @ArrayMaxSize(PACKAGE_BADGES_MAX, {
    message: `Las etiquetas admiten hasta ${PACKAGE_BADGES_MAX}.`,
  })
  @IsString({ each: true, message: 'Cada etiqueta debe ser texto.' })
  @MaxLength(PACKAGE_BADGE_LABEL_MAX, {
    each: true,
    message: `Cada etiqueta admite hasta ${PACKAGE_BADGE_LABEL_MAX} caracteres.`,
  })
  badges!: string[];

  @ApiProperty({ type: String, nullable: true, maxLength: PACKAGE_META_TITLE_MAX })
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  @MaxLength(PACKAGE_META_TITLE_MAX, {
    message: `El título SEO admite hasta ${PACKAGE_META_TITLE_MAX} caracteres.`,
  })
  metaTitle!: string | null;

  @ApiProperty({ type: String, nullable: true, maxLength: PACKAGE_META_DESCRIPTION_MAX })
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  @MaxLength(PACKAGE_META_DESCRIPTION_MAX, {
    message: `La descripción SEO admite hasta ${PACKAGE_META_DESCRIPTION_MAX} caracteres.`,
  })
  metaDescription!: string | null;
}

export class PackageListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Busca en el título.' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class SlugCheckQueryDto {
  @ApiProperty()
  @IsString()
  @MaxLength(PACKAGE_SLUG_MAX * 2)
  slug!: string;

  @ApiPropertyOptional({ description: 'El paquete que se edita (no cuenta como ocupado).' })
  @IsOptional()
  @IsString()
  @MaxLength(ID_MAX)
  excludeId?: string;
}

// ─── Paso 2 · Salidas y tarifas (HU-CRU-11, HU-CRU-12 y HU-CRU-13) ───

const usdMessage = (field: string) =>
  `${field}: escribe un monto en USD con hasta 2 decimales (por ejemplo, 949 o 949.50).`;
const DATE_MESSAGE = 'Escribe la fecha como AAAA-MM-DD.';

export class DepartureInputDto {
  @ApiPropertyOptional({ type: String, nullable: true, description: 'null = salida nueva' })
  @IsOptional()
  @IsString()
  @MaxLength(ID_MAX)
  id!: string | null;

  @ApiProperty({ example: '2027-01-10' })
  @Matches(BUSINESS_DATE_PATTERN, { message: `Zarpe: ${DATE_MESSAGE}` })
  departureDate!: string;

  @ApiProperty({ example: '2027-01-17' })
  @Matches(BUSINESS_DATE_PATTERN, { message: `Regreso: ${DATE_MESSAGE}` })
  returnDate!: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: '949' })
  @IsOptional()
  @Matches(USD_AMOUNT_PATTERN, { message: usdMessage('Precio desde') })
  priceFromUsd!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, example: '178' })
  @IsOptional()
  @Matches(USD_AMOUNT_PATTERN, { message: usdMessage('Tasas') })
  taxesUsd!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  @IsOptional()
  @IsInt({ message: 'El cupo debe ser un número entero de 0 o más.' })
  @Min(0, { message: 'El cupo debe ser un número entero de 0 o más.' })
  @Max(DEPARTURE_CAPACITY_MAX, { message: `El cupo admite hasta ${DEPARTURE_CAPACITY_MAX}.` })
  capacity!: number | null;

  @ApiProperty({ enum: DEPARTURE_STATUSES })
  @IsIn(DEPARTURE_STATUSES, { message: 'Elige el estado de la salida: Activa o Agotada.' })
  status!: DepartureStatus;

  @ApiPropertyOptional({ type: String, nullable: true, description: 'Instante ISO 8601' })
  @IsOptional()
  @IsDateString({}, { message: 'El cierre de venta no es una fecha válida.' })
  saleClosesAt!: string | null;
}

export class SavePackageDeparturesDto implements SavePackageDeparturesRequest {
  @ApiProperty({ description: 'El updatedAt leído; si cambió, 409.' })
  @IsDateString({}, { message: 'Falta la versión del paquete (updatedAt).' })
  updatedAt!: string;

  @ApiProperty({ enum: PACKAGE_DATE_MODES })
  @IsIn(PACKAGE_DATE_MODES, { message: 'Elige la modalidad: fecha única o varias salidas.' })
  dateMode!: PackageDateMode;

  @ApiProperty()
  @IsBoolean()
  faresByDeparture!: boolean;

  @ApiProperty({ type: [DepartureInputDto] })
  @IsArray()
  @ArrayMaxSize(PACKAGE_DEPARTURES_MAX, {
    message: `Se admiten hasta ${PACKAGE_DEPARTURES_MAX} salidas.`,
  })
  @ValidateNested({ each: true })
  @Type(() => DepartureInputDto)
  departures!: DepartureInputDto[];
}

export class FareInputDto {
  @ApiProperty()
  @IsString({ message: 'Elige la categoría de cabina.' })
  @IsNotEmpty({ message: 'Elige la categoría de cabina.' })
  @MaxLength(ID_MAX)
  cabinCategoryId!: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: 'Solo crucero' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(FARE_VARIANT_NAME_MAX, {
    message: `La variante admite hasta ${FARE_VARIANT_NAME_MAX} caracteres.`,
  })
  variantName!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, description: 'null = todas las salidas' })
  @IsOptional()
  @IsString()
  @MaxLength(ID_MAX)
  departureId!: string | null;

  @ApiProperty({ default: true })
  @IsBoolean()
  isGuaranteed!: boolean;

  @ApiProperty({ minimum: FARE_OCCUPANCY.min, maximum: FARE_OCCUPANCY.max, default: 2 })
  @IsInt({ message: OCCUPANCY_MESSAGE })
  @Min(FARE_OCCUPANCY.min, { message: OCCUPANCY_MESSAGE })
  @Max(FARE_OCCUPANCY.max, { message: OCCUPANCY_MESSAGE })
  occupancy!: number;

  @ApiProperty({ example: '457' })
  @Matches(USD_AMOUNT_PATTERN, { message: usdMessage('Programa por pasajero') })
  programPriceUsd!: string;

  @ApiProperty({ example: '342' })
  @Matches(USD_AMOUNT_PATTERN, { message: usdMessage('Impuestos por pasajero') })
  taxesUsd!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @Matches(USD_AMOUNT_PATTERN, { message: usdMessage('Precio anterior') })
  previousPriceUsd!: string | null;
}

export class SavePackageFaresDto implements SavePackageFaresRequest {
  @ApiProperty({ description: 'El updatedAt leído; si cambió, 409.' })
  @IsDateString({}, { message: 'Falta la versión del paquete (updatedAt).' })
  updatedAt!: string;

  @ApiProperty({ type: [FareInputDto] })
  @IsArray()
  @ArrayMaxSize(PACKAGE_FARES_MAX, { message: `Se admiten hasta ${PACKAGE_FARES_MAX} tarifas.` })
  @ValidateNested({ each: true })
  @Type(() => FareInputDto)
  fares!: FareInputDto[];
}
