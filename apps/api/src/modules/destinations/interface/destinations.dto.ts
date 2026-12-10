import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Validate,
  ValidateIf,
  ValidatorConstraint,
  type ValidatorConstraintInterface,
} from 'class-validator';
import {
  isBusinessDate,
  SLUG_MAX_LENGTH,
  type SaveRegionRequest,
  type SaveSpecialEventRequest,
} from '@atlas/shared';
import { Trim } from '../../../shared/catalog/catalog.dto.js';

const REGION_NAME_MAX = 100;
const EVENT_NAME_MAX = 120;

@ValidatorConstraint({ name: 'businessDate' })
class BusinessDateConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return typeof value === 'string' && isBusinessDate(value);
  }
}

export class SaveRegionDto implements SaveRegionRequest {
  @ApiProperty({ maxLength: REGION_NAME_MAX, example: 'Caribe' })
  @Trim()
  @IsString({ message: 'El nombre debe ser texto.' })
  @IsNotEmpty({ message: 'Escribe el nombre de la región.' })
  @MaxLength(REGION_NAME_MAX, { message: `El nombre admite hasta ${REGION_NAME_MAX} caracteres.` })
  name!: string;

  @ApiPropertyOptional({ maxLength: SLUG_MAX_LENGTH, description: 'Vacío: se genera del nombre.' })
  @IsOptional()
  @Trim()
  @IsString({ message: 'El slug debe ser texto.' })
  @MaxLength(SLUG_MAX_LENGTH, { message: `El slug admite hasta ${SLUG_MAX_LENGTH} caracteres.` })
  slug?: string;
}

export class SaveSpecialEventDto implements SaveSpecialEventRequest {
  @ApiProperty({ maxLength: EVENT_NAME_MAX, example: 'Cyber Day' })
  @Trim()
  @IsString({ message: 'El nombre debe ser texto.' })
  @IsNotEmpty({ message: 'Escribe el nombre del evento.' })
  @MaxLength(EVENT_NAME_MAX, { message: `El nombre admite hasta ${EVENT_NAME_MAX} caracteres.` })
  name!: string;

  @ApiPropertyOptional({ maxLength: SLUG_MAX_LENGTH, description: 'Vacío: se genera del nombre.' })
  @IsOptional()
  @Trim()
  @IsString({ message: 'El slug debe ser texto.' })
  @MaxLength(SLUG_MAX_LENGTH, { message: `El slug admite hasta ${SLUG_MAX_LENGTH} caracteres.` })
  slug?: string;

  @ApiProperty({ type: String, nullable: true, example: '2027-06-02', description: 'AAAA-MM-DD' })
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @Validate(BusinessDateConstraint, { message: 'La fecha de inicio no es válida.' })
  startsOn: string | null = null;

  @ApiProperty({ type: String, nullable: true, example: '2027-06-04', description: 'AAAA-MM-DD' })
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @Validate(BusinessDateConstraint, { message: 'La fecha de fin no es válida.' })
  endsOn: string | null = null;
}
