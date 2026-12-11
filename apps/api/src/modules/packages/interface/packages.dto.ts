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
  AIRLINE_NAME_MAX,
  BUSINESS_DATE_PATTERN,
  FLIGHT_SEGMENT_TYPES,
  HOTEL_BOARD_BASIS_MAX,
  HOTEL_CITY_MAX,
  HOTEL_NAME_MAX,
  HOTEL_STAY_TIMINGS,
  HOTEL_STAYS_MAX,
  ITINERARY_DAY_TYPES,
  ITINERARY_DAYS_MAX,
  ITINERARY_DESCRIPTION_MAX,
  ITINERARY_NOTE_MAX,
  LOCAL_DATE_TIME_PATTERN,
  TIME_PATTERN,
  TRANSFER_ROUTE_MAX,
  TRANSFERS_MAX,
  type FlightSegmentType,
  type HotelStayTiming,
  type ItineraryDayType,
  type SavePackageItineraryRequest,
  type SavePackageRouteRequest,
  type SavePackageTravelRequest,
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
  CONDITIONS_BODY_MAX,
  EXTRA_DESCRIPTION_MAX,
  EXTRA_NAME_MAX,
  INCLUSION_DETAIL_MAX,
  INCLUSION_KINDS,
  PACKAGE_EXTRAS_MAX,
  type InclusionKind,
  type PackageExtra,
  type SavePackageHighlightsRequest,
  type SavePackageInclusionsRequest,
  type SavePackageTermsRequest,
  BUSINESS_DATE_TIME_PATTERN,
  PACKAGE_LIST_TABS,
  PACKAGE_VALIDITY_FILTERS,
  type PackageListTab,
  type PackageStatusRequest,
  type SavePackageScheduleRequest,
  type PackageValidityFilter,
  type PackageTrashRequest,
} from '@atlas/shared';
import { CancellationTierDto } from '../../catalogs/interface/cruise-lines.dto.js';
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

  @ApiProperty({ description: 'Marcada, el itinerario no cambia la duración.' })
  @IsBoolean()
  durationIsManual!: boolean;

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
  @ApiPropertyOptional({ enum: PACKAGE_LIST_TABS, default: 'ALL' })
  @IsOptional()
  @IsIn(PACKAGE_LIST_TABS)
  tab?: PackageListTab;

  @ApiPropertyOptional({ description: 'Busca en el título.' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(191)
  cruiseLineId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(191)
  shipId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(191)
  regionId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(191)
  specialEventId?: string;

  @ApiPropertyOptional({ enum: PACKAGE_VALIDITY_FILTERS })
  @IsOptional()
  @IsIn(PACKAGE_VALIDITY_FILTERS)
  validity?: PackageValidityFilter;

  @ApiPropertyOptional({ description: 'AAAA-MM-DD (Santiago).' })
  @IsOptional()
  @Matches(BUSINESS_DATE_PATTERN, { message: 'La fecha "desde" debe tener el formato AAAA-MM-DD.' })
  createdFrom?: string;

  @ApiPropertyOptional({ description: 'AAAA-MM-DD (Santiago).' })
  @IsOptional()
  @Matches(BUSINESS_DATE_PATTERN, { message: 'La fecha "hasta" debe tener el formato AAAA-MM-DD.' })
  createdTo?: string;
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

// ─── Pasos 3, 4 y 6 · Itinerario, vuelos, hotel, traslados y ruta (HU-CRU-15 a HU-CRU-18) ───

const TIME_MESSAGE = 'Escribe la hora en formato de 24 horas (por ejemplo, 07:00 o 17:30).';

export class ItineraryDayInputDto {
  @ApiProperty({ enum: ITINERARY_DAY_TYPES })
  @IsIn(ITINERARY_DAY_TYPES, { message: 'Elige el tipo de día: Puerto o Navegación.' })
  dayType!: ItineraryDayType;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(ID_MAX)
  portId!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, example: '07:00' })
  @IsOptional()
  @Matches(TIME_PATTERN, { message: `Llegada: ${TIME_MESSAGE}` })
  arrivalTime!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, example: '17:00' })
  @IsOptional()
  @Matches(TIME_PATTERN, { message: `Salida: ${TIME_MESSAGE}` })
  departureTime!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: ITINERARY_NOTE_MAX })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(ITINERARY_NOTE_MAX, {
    message: `La nota admite hasta ${ITINERARY_NOTE_MAX} caracteres.`,
  })
  note!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(ID_MAX)
  imageMediaId!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: ITINERARY_DESCRIPTION_MAX })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(ITINERARY_DESCRIPTION_MAX, {
    message: `La descripción del día admite hasta ${ITINERARY_DESCRIPTION_MAX} caracteres.`,
  })
  descriptionOverride!: string | null;
}

export class SavePackageItineraryDto implements SavePackageItineraryRequest {
  @ApiProperty({ description: 'El updatedAt leído; si cambió, 409.' })
  @IsDateString({}, { message: 'Falta la versión del paquete (updatedAt).' })
  updatedAt!: string;

  @ApiProperty({ type: [ItineraryDayInputDto], description: 'En su orden: día 1, 2, 3…' })
  @IsArray()
  @ArrayMaxSize(ITINERARY_DAYS_MAX, {
    message: `El itinerario admite hasta ${ITINERARY_DAYS_MAX} días.`,
  })
  @ValidateNested({ each: true })
  @Type(() => ItineraryDayInputDto)
  days!: ItineraryDayInputDto[];
}

export class FlightSegmentInputDto {
  @ApiProperty({ enum: FLIGHT_SEGMENT_TYPES })
  @IsIn(FLIGHT_SEGMENT_TYPES, { message: 'El tramo debe ser Ida o Regreso.' })
  segmentType!: FlightSegmentType;

  @ApiProperty({ example: 'LATAM', maxLength: AIRLINE_NAME_MAX })
  @Trim()
  @IsString({ message: 'Escribe la aerolínea.' })
  @IsNotEmpty({ message: 'Escribe la aerolínea.' })
  @MaxLength(AIRLINE_NAME_MAX, {
    message: `La aerolínea admite hasta ${AIRLINE_NAME_MAX} caracteres.`,
  })
  airlineName!: string;

  @ApiProperty({ example: '2027-01-09T23:00', description: 'Fecha y hora local de salida' })
  @Matches(LOCAL_DATE_TIME_PATTERN, { message: 'Escribe la fecha y la hora de salida del vuelo.' })
  departsAtLocal!: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: '07:40' })
  @IsOptional()
  @Matches(TIME_PATTERN, { message: `Llegada del vuelo: ${TIME_MESSAGE}` })
  arrivalTime!: string | null;
}

export class HotelStayInputDto {
  @ApiPropertyOptional({ type: String, nullable: true, description: 'null = todas las salidas' })
  @IsOptional()
  @IsString()
  @MaxLength(ID_MAX)
  departureId!: string | null;

  @ApiProperty({ enum: HOTEL_STAY_TIMINGS })
  @IsIn(HOTEL_STAY_TIMINGS, { message: 'Elige si el hotel es antes o después del crucero.' })
  timing!: HotelStayTiming;

  @ApiProperty({ example: 'Doral Inn & Suites Miami Airport West', maxLength: HOTEL_NAME_MAX })
  @Trim()
  @IsString({ message: 'Escribe el nombre del hotel.' })
  @IsNotEmpty({ message: 'Escribe el nombre del hotel.' })
  @MaxLength(HOTEL_NAME_MAX, { message: `El hotel admite hasta ${HOTEL_NAME_MAX} caracteres.` })
  hotelName!: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: 'Miami' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(HOTEL_CITY_MAX, { message: `La ciudad admite hasta ${HOTEL_CITY_MAX} caracteres.` })
  city!: string | null;

  @ApiProperty({ example: '2027-01-09' })
  @Matches(BUSINESS_DATE_PATTERN, { message: `Entrada al hotel: ${DATE_MESSAGE}` })
  checkInDate!: string;

  @ApiProperty({ example: '2027-01-10' })
  @Matches(BUSINESS_DATE_PATTERN, { message: `Salida del hotel: ${DATE_MESSAGE}` })
  checkOutDate!: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: 'Alojamiento y desayuno' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(HOTEL_BOARD_BASIS_MAX, {
    message: `El régimen admite hasta ${HOTEL_BOARD_BASIS_MAX} caracteres.`,
  })
  boardBasis!: string | null;
}

export class SavePackageTravelDto implements SavePackageTravelRequest {
  @ApiProperty({ description: 'El updatedAt leído; si cambió, 409.' })
  @IsDateString({}, { message: 'Falta la versión del paquete (updatedAt).' })
  updatedAt!: string;

  @ApiProperty()
  @IsBoolean()
  includesFlights!: boolean;

  @ApiProperty({ type: [FlightSegmentInputDto], description: 'Ida y Regreso (D-56)' })
  @IsArray()
  @ArrayMaxSize(FLIGHT_SEGMENT_TYPES.length, {
    message: 'Se admite un vuelo de ida y uno de regreso.',
  })
  @ValidateNested({ each: true })
  @Type(() => FlightSegmentInputDto)
  flights!: FlightSegmentInputDto[];

  @ApiProperty({ type: [HotelStayInputDto] })
  @IsArray()
  @ArrayMaxSize(HOTEL_STAYS_MAX, {
    message: `Se admiten hasta ${HOTEL_STAYS_MAX} estadías de hotel.`,
  })
  @ValidateNested({ each: true })
  @Type(() => HotelStayInputDto)
  hotelStays!: HotelStayInputDto[];

  @ApiProperty({ type: [String], example: ['Aeropuerto – hotel – puerto – aeropuerto'] })
  @IsArray()
  @ArrayMaxSize(TRANSFERS_MAX, { message: `Se admiten hasta ${TRANSFERS_MAX} traslados.` })
  @IsString({ each: true })
  @MaxLength(TRANSFER_ROUTE_MAX, {
    each: true,
    message: `Cada traslado admite hasta ${TRANSFER_ROUTE_MAX} caracteres.`,
  })
  transfers!: string[];
}

export class SavePackageRouteDto implements SavePackageRouteRequest {
  @ApiProperty({ description: 'El updatedAt leído; si cambió, 409.' })
  @IsDateString({}, { message: 'Falta la versión del paquete (updatedAt).' })
  updatedAt!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(ID_MAX)
  routeMapMediaId!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(ID_MAX)
  routeMapMobileMediaId!: string | null;
}

// ─── Pasos 5 a 7 · Contenido comercial (HU-CRU-19 a HU-CRU-23) ───

export class PackageInclusionInputDto {
  @ApiProperty()
  @IsString({ message: 'Cada fila debe tener su ítem.' })
  @IsNotEmpty({ message: 'Cada fila debe tener su ítem.' })
  @MaxLength(ID_MAX)
  inclusionItemId!: string;

  @ApiProperty({ enum: INCLUSION_KINDS })
  @IsIn(INCLUSION_KINDS, { message: 'Elige Incluye o No incluye.' })
  kind!: InclusionKind;

  @ApiProperty({ type: String, nullable: true, maxLength: INCLUSION_DETAIL_MAX })
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'El detalle debe ser texto.' })
  @MaxLength(INCLUSION_DETAIL_MAX, {
    message: `El detalle admite hasta ${INCLUSION_DETAIL_MAX} caracteres.`,
  })
  detail!: string | null;
}

export class SavePackageInclusionsDto implements SavePackageInclusionsRequest {
  @ApiProperty({ description: 'El updatedAt leído; si cambió, 409.' })
  @IsDateString({}, { message: 'Falta la versión del paquete (updatedAt).' })
  updatedAt!: string;

  @ApiProperty({ type: [PackageInclusionInputDto], description: 'Cada columna en su orden.' })
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => PackageInclusionInputDto)
  items!: PackageInclusionInputDto[];
}

export class SavePackageHighlightsDto implements SavePackageHighlightsRequest {
  @ApiProperty({ description: 'El updatedAt leído; si cambió, 409.' })
  @IsDateString({}, { message: 'Falta la versión del paquete (updatedAt).' })
  updatedAt!: string;

  @ApiProperty({
    type: [String],
    description: 'Tarjetas en su orden (máximo 10, se valida aparte).',
  })
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  @MaxLength(ID_MAX, { each: true })
  cardIds!: string[];
}

export class PackageExtraInputDto implements PackageExtra {
  @ApiProperty({ maxLength: EXTRA_NAME_MAX, example: 'Paquete de bebidas Easy' })
  @Trim()
  @IsString({ message: 'El nombre del adicional debe ser texto.' })
  @IsNotEmpty({ message: 'Escribe el nombre del adicional.' })
  @MaxLength(EXTRA_NAME_MAX, {
    message: `El nombre del adicional admite hasta ${EXTRA_NAME_MAX} caracteres.`,
  })
  name!: string;

  @ApiProperty({ type: String, nullable: true, maxLength: EXTRA_DESCRIPTION_MAX })
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'La descripción del adicional debe ser texto.' })
  @MaxLength(EXTRA_DESCRIPTION_MAX, {
    message: `La descripción del adicional admite hasta ${EXTRA_DESCRIPTION_MAX} caracteres.`,
  })
  description!: string | null;

  @ApiProperty({ type: String, nullable: true, example: '120' })
  @ValidateIf((_, value) => value !== null && value !== undefined && value !== '')
  @Matches(USD_AMOUNT_PATTERN, { message: usdMessage('Precio del adicional') })
  priceUsd!: string | null;

  @ApiProperty({ type: String, nullable: true, description: 'Variante de tarifa ligada.' })
  @ValidateIf((_, value) => value !== null && value !== undefined && value !== '')
  @IsString()
  @MaxLength(ID_MAX)
  variantId!: string | null;
}

export class SavePackageTermsDto implements SavePackageTermsRequest {
  @ApiProperty({ description: 'El updatedAt leído; si cambió, 409.' })
  @IsDateString({}, { message: 'Falta la versión del paquete (updatedAt).' })
  updatedAt!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Texto plano: párrafos y "- " viñetas.',
  })
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString({ message: 'Las condiciones deben ser texto.' })
  @MaxLength(CONDITIONS_BODY_MAX * 2, { message: 'Las condiciones son demasiado largas.' })
  conditionsBody!: string | null;

  @ApiProperty({ type: [CancellationTierDto] })
  @IsArray()
  @ArrayMaxSize(20, { message: 'La política admite hasta 20 tramos.' })
  @ValidateNested({ each: true })
  @Type(() => CancellationTierDto)
  cancellationTiers!: CancellationTierDto[];

  @ApiProperty()
  @IsBoolean({ message: 'Indica si las propinas están incluidas.' })
  tipsIncluded!: boolean;

  @ApiProperty({ type: String, nullable: true, example: '16' })
  @ValidateIf((_, value) => value !== null && value !== undefined && value !== '')
  @Matches(USD_AMOUNT_PATTERN, { message: usdMessage('Propina prepago por noche') })
  tipsPrepaidPerNightUsd!: string | null;

  @ApiProperty({ type: String, nullable: true, example: '18' })
  @ValidateIf((_, value) => value !== null && value !== undefined && value !== '')
  @Matches(USD_AMOUNT_PATTERN, { message: usdMessage('Propina a bordo por noche') })
  tipsOnboardPerNightUsd!: string | null;

  @ApiProperty({ type: [PackageExtraInputDto] })
  @IsArray()
  @ArrayMaxSize(PACKAGE_EXTRAS_MAX, {
    message: `Se admiten hasta ${PACKAGE_EXTRAS_MAX} adicionales.`,
  })
  @ValidateNested({ each: true })
  @Type(() => PackageExtraInputDto)
  extras!: PackageExtraInputDto[];
}

const SANTIAGO_DATE_TIME_MESSAGE = 'Usa fecha y hora de Santiago con el formato AAAA-MM-DDTHH:mm.';

/** Paso 8 (D-64): fechas y horas de Santiago; la API las guarda en UTC. */
export class SavePackageScheduleDto implements SavePackageScheduleRequest {
  @ApiProperty({ description: 'El updatedAt leído; si cambió, 409.' })
  @IsDateString({}, { message: 'Falta la versión del paquete (updatedAt).' })
  updatedAt!: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: '2027-01-05T23:59' })
  @IsOptional()
  @Matches(BUSINESS_DATE_TIME_PATTERN, { message: SANTIAGO_DATE_TIME_MESSAGE })
  saleDeadlineAt!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, example: '2026-12-15T09:00' })
  @IsOptional()
  @Matches(BUSINESS_DATE_TIME_PATTERN, { message: SANTIAGO_DATE_TIME_MESSAGE })
  publishFrom!: string | null;
}

/** Publicar (y, en la parte B, despublicar con motivo). */
export class PackageStatusRequestDto implements PackageStatusRequest {
  @ApiProperty({ description: 'El updatedAt leído; si cambió, 409.' })
  @IsDateString({}, { message: 'Falta la versión del paquete (updatedAt).' })
  updatedAt!: string;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255, { message: 'El motivo admite hasta 255 caracteres.' })
  reason?: string;
}

export class PackageTrashRequestDto implements PackageTrashRequest {
  @ApiProperty({ description: 'El updatedAt leído; si cambió, 409.' })
  @IsDateString({}, { message: 'Falta la versión del paquete (updatedAt).' })
  updatedAt!: string;

  @ApiProperty({ description: 'El título del paquete, escrito para confirmar (HU-CRU-28).' })
  @IsString({ message: 'Escribe el título del paquete para confirmar.' })
  @MaxLength(255)
  confirmTitle!: string;
}

/** Solo la versión leída (restaurar). */
export class PackageVersionDto {
  @ApiProperty({ description: 'El updatedAt leído; si cambió, 409.' })
  @IsDateString({}, { message: 'Falta la versión del paquete (updatedAt).' })
  updatedAt!: string;
}
