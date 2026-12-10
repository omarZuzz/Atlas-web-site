import { ApiProperty } from '@nestjs/swagger';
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
  PENALTY_TYPES,
  USD_AMOUNT_PATTERN,
  type CancellationTier,
  type PenaltyType,
  type SaveCancellationPolicyRequest,
  type SaveCruiseLineRequest,
} from '@atlas/shared';
import { Trim } from '../../../shared/catalog/catalog.dto.js';

const NAME_MAX = 120;
const TIPS_NOTES_MAX = 500;
/** `SMALLINT UNSIGNED` de MySQL. */
const SMALLINT_MAX = 65_535;
const TIERS_MAX = 20;

const usdMessage = (field: string) =>
  `${field}: escribe un monto en USD mayor o igual a 0, con hasta 2 decimales.`;

export class SaveCruiseLineDto implements SaveCruiseLineRequest {
  @ApiProperty({ maxLength: NAME_MAX, example: 'MSC Cruceros' })
  @Trim()
  @IsString({ message: 'El nombre debe ser texto.' })
  @IsNotEmpty({ message: 'Escribe el nombre de la naviera.' })
  @MaxLength(NAME_MAX, { message: `El nombre admite hasta ${NAME_MAX} caracteres.` })
  name!: string;

  @ApiProperty({ description: 'Archivo de la biblioteca con perfil `logo`.' })
  @IsString({ message: 'Elige el logo de la naviera.' })
  @IsNotEmpty({ message: 'Elige el logo de la naviera.' })
  logoMediaId!: string;

  @ApiProperty({ type: String, nullable: true, example: '20.00' })
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @Matches(USD_AMOUNT_PATTERN, { message: usdMessage('Propina prepago por noche') })
  tipsPrepaidPerNightUsd: string | null = null;

  @ApiProperty({ type: String, nullable: true, example: '22.00' })
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @Matches(USD_AMOUNT_PATTERN, { message: usdMessage('Propina a bordo por noche') })
  tipsOnboardPerNightUsd: string | null = null;

  @ApiProperty({ type: String, nullable: true, maxLength: TIPS_NOTES_MAX })
  @IsOptional()
  @IsString({ message: 'La nota de propinas debe ser texto.' })
  @MaxLength(TIPS_NOTES_MAX, {
    message: `La nota de propinas admite hasta ${TIPS_NOTES_MAX} caracteres.`,
  })
  tipsNotes: string | null = null;
}

export class CancellationTierDto implements CancellationTier {
  @ApiProperty({ minimum: 0, example: 30, description: 'Desde (días antes del zarpe).' })
  @Type(() => Number)
  @IsInt({ message: '"Desde" debe ser un número entero de días.' })
  @Min(0, { message: '"Desde" debe ser 0 o más días.' })
  @Max(SMALLINT_MAX)
  daysBeforeMin!: number;

  @ApiProperty({ type: Number, nullable: true, example: 59, description: 'Vacío = "o más".' })
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @Type(() => Number)
  @IsInt({ message: '"Hasta" debe ser un número entero de días.' })
  @Min(0, { message: '"Hasta" debe ser 0 o más días.' })
  @Max(SMALLINT_MAX)
  daysBeforeMax: number | null = null;

  @ApiProperty({ enum: PENALTY_TYPES })
  @IsIn(PENALTY_TYPES, { message: 'Elige el tipo de penalidad: monto fijo o porcentaje.' })
  penaltyType!: PenaltyType;

  @ApiProperty({ example: '25' })
  @Matches(USD_AMOUNT_PATTERN, {
    message: 'El valor de la penalidad debe ser 0 o más, con hasta 2 decimales.',
  })
  penaltyValue!: string;
}

export class SaveCancellationPolicyDto implements SaveCancellationPolicyRequest {
  @ApiProperty({ maxLength: NAME_MAX, example: 'Menos de 15 noches' })
  @Trim()
  @IsString({ message: 'El nombre debe ser texto.' })
  @IsNotEmpty({ message: 'Escribe el nombre de la política.' })
  @MaxLength(NAME_MAX, { message: `El nombre admite hasta ${NAME_MAX} caracteres.` })
  name!: string;

  @ApiProperty({ type: Number, nullable: true, example: 1 })
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @Type(() => Number)
  @IsInt({ message: 'El mínimo de noches debe ser un número entero.' })
  @Min(0, { message: 'El mínimo de noches debe ser 0 o más.' })
  @Max(SMALLINT_MAX)
  minNights: number | null = null;

  @ApiProperty({ type: Number, nullable: true, example: 14 })
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @Type(() => Number)
  @IsInt({ message: 'El máximo de noches debe ser un número entero.' })
  @Min(0, { message: 'El máximo de noches debe ser 0 o más.' })
  @Max(SMALLINT_MAX)
  maxNights: number | null = null;

  @ApiProperty({ default: true })
  @IsOptional()
  @IsBoolean({ message: 'Indica si la política está activa.' })
  isActive: boolean = true;

  @ApiProperty({ type: [CancellationTierDto] })
  @ArrayMaxSize(TIERS_MAX, { message: `Una política admite hasta ${TIERS_MAX} tramos.` })
  @ValidateNested({ each: true })
  @Type(() => CancellationTierDto)
  tiers!: CancellationTierDto[];
}
