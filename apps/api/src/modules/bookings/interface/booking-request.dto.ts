import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  Equals,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  BOOKING_DOCUMENTS,
  BOOKING_PASSENGERS,
  BOOKING_REQUEST_STATUSES,
  BOOKING_TEXT_LIMITS,
  BOOKING_TRAVELER_TYPES,
  type BookingDocuments,
  type BookingRequestItem,
  type BookingRequestStatus,
  type BookingTravelerType,
} from '@atlas/shared';
import { PaginationMetaDto } from '../../../shared/catalog/catalog-response.dto.js';
import { PaginationQueryDto } from '../../../shared/pagination/pagination-query.dto.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/** `POST /booking-requests` (D-93). Mensajes en español de Chile, por campo. */
export class CreateBookingRequestDto {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(160) packageSlug!: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(191) departureId!: string;

  @ApiProperty({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(191)
  cabinCategoryId!: string | null;

  @ApiProperty({ minimum: BOOKING_PASSENGERS.adultsMin, maximum: BOOKING_PASSENGERS.adultsMax })
  @Type(() => Number)
  @IsInt({ message: 'Elige la cantidad de adultos.' })
  @Min(BOOKING_PASSENGERS.adultsMin, { message: 'Debe viajar al menos 1 adulto.' })
  @Max(BOOKING_PASSENGERS.adultsMax, { message: 'Son máximo 4 adultos por cabina.' })
  adults!: number;

  @ApiProperty({ minimum: 0, maximum: BOOKING_PASSENGERS.minorsMax })
  @Type(() => Number)
  @IsInt({ message: 'Elige la cantidad de menores.' })
  @Min(0, { message: 'Elige la cantidad de menores.' })
  @Max(BOOKING_PASSENGERS.minorsMax, { message: 'Son máximo 3 menores por cabina.' })
  minors!: number;

  @ApiProperty({ enum: BOOKING_DOCUMENTS })
  @IsIn(BOOKING_DOCUMENTS, { message: 'Elige qué documentos tienes.' })
  documents!: BookingDocuments;

  @ApiProperty({ enum: BOOKING_TRAVELER_TYPES })
  @IsIn(BOOKING_TRAVELER_TYPES, { message: 'Cuéntanos si has viajado antes con nosotros.' })
  travelerType!: BookingTravelerType;

  @ApiProperty({ maxLength: BOOKING_TEXT_LIMITS.fullName })
  @Transform(trim)
  @IsString({ message: 'Escribe tu nombre y apellido.' })
  @MinLength(3, { message: 'Escribe tu nombre y apellido.' })
  @MaxLength(BOOKING_TEXT_LIMITS.fullName, { message: 'El nombre es demasiado largo.' })
  fullName!: string;

  @ApiProperty({ maxLength: BOOKING_TEXT_LIMITS.email })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString({ message: 'Escribe tu correo electrónico.' })
  @MaxLength(BOOKING_TEXT_LIMITS.email, { message: 'El correo es demasiado largo.' })
  @IsEmail({}, { message: 'Revisa el formato del correo.' })
  email!: string;

  @ApiProperty({ maxLength: BOOKING_TEXT_LIMITS.phone })
  @Transform(trim)
  @IsString({ message: 'Escribe tu WhatsApp o teléfono.' })
  @MinLength(7, { message: 'Revisa el número de WhatsApp o teléfono.' })
  @MaxLength(BOOKING_TEXT_LIMITS.phone, { message: 'Revisa el número de WhatsApp o teléfono.' })
  phone!: string;

  @ApiProperty({ enum: [true] })
  @Equals(true, { message: 'Debes aceptar la política de privacidad.' })
  consent!: true;

  /** Trampa para bots: el formulario la deja oculta y vacía. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  website?: string;
}

export class BookingRequestCreatedDto {
  @ApiProperty() id!: string;
}

export class BookingRequestListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: BOOKING_REQUEST_STATUSES })
  @IsOptional()
  @IsIn(BOOKING_REQUEST_STATUSES)
  status?: BookingRequestStatus;

  @ApiPropertyOptional({ description: 'Nombre o correo.' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class UpdateBookingRequestStatusDto {
  @ApiProperty({ enum: BOOKING_REQUEST_STATUSES })
  @IsIn(BOOKING_REQUEST_STATUSES, { message: 'Elige un estado válido.' })
  status!: BookingRequestStatus;
}

export class BookingRequestDto implements BookingRequestItem {
  @ApiProperty() id!: string;
  @ApiProperty({ enum: BOOKING_REQUEST_STATUSES }) status!: BookingRequestStatus;
  @ApiProperty() createdAt!: string;
  @ApiProperty() updatedAt!: string;
  @ApiProperty() fullName!: string;
  @ApiProperty() email!: string;
  @ApiProperty() phone!: string;
  @ApiProperty({ type: String, nullable: true }) packageId!: string | null;
  @ApiProperty() packageSlug!: string;
  @ApiProperty() packageTitle!: string;
  @ApiProperty() departureDate!: string;
  @ApiProperty() returnDate!: string;
  @ApiProperty() departurePort!: string;
  @ApiProperty() nights!: number;
  @ApiProperty({ type: String, nullable: true }) cabinName!: string | null;
  @ApiProperty() adults!: number;
  @ApiProperty() minors!: number;
  @ApiProperty({ enum: BOOKING_DOCUMENTS }) documents!: BookingDocuments;
  @ApiProperty({ enum: BOOKING_TRAVELER_TYPES }) travelerType!: BookingTravelerType;
  @ApiProperty() consentAt!: string;
}

export class BookingRequestCountsDto {
  @ApiProperty() ALL!: number;
  @ApiProperty() NEW!: number;
  @ApiProperty() CONTACTED!: number;
  @ApiProperty() CLOSED!: number;
  @ApiProperty() DISCARDED!: number;
}

export class BookingRequestListResponseDto {
  @ApiProperty({ type: [BookingRequestDto] }) data!: BookingRequestDto[];
  @ApiProperty({ type: PaginationMetaDto }) meta!: PaginationMetaDto;
  @ApiProperty({ type: BookingRequestCountsDto }) counts!: BookingRequestCountsDto;
}
