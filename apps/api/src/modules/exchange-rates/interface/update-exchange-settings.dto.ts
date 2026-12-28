import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  CLP_ROUNDINGS,
  EXCHANGE_RATE_RANGE,
  SPREAD_PCT_RANGE,
  type ClpRounding,
  type UpdateExchangeSettingsRequest,
} from '@atlas/shared';
import { IsIn, IsNumber, IsOptional, Max, Min, ValidateIf } from 'class-validator';
import { EXCHANGE_SETTINGS_MESSAGES as MESSAGES } from '../application/exchange-rate-messages.js';

/** Cuerpo de PUT /admin/settings/exchange (HU-CRU-41). */
export class UpdateExchangeSettingsDto implements UpdateExchangeSettingsRequest {
  @ApiProperty({ minimum: 0, maximum: 10, example: 2, description: 'Margen en %' })
  @IsNumber(
    { maxDecimalPlaces: 2, allowNaN: false, allowInfinity: false },
    { message: MESSAGES.spreadDecimals },
  )
  @Min(SPREAD_PCT_RANGE.min, { message: MESSAGES.spreadRange })
  @Max(SPREAD_PCT_RANGE.max, { message: MESSAGES.spreadRange })
  spreadPct!: number;

  @ApiProperty({ enum: CLP_ROUNDINGS, example: 'THOUSAND' })
  @IsIn(CLP_ROUNDINGS, { message: MESSAGES.rounding })
  rounding!: ClpRounding;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    example: null,
    description: 'Si tiene valor, reemplaza al dólar automático. null = automático.',
  })
  @IsOptional()
  @ValidateIf((dto: UpdateExchangeSettingsDto) => dto.manualRate !== null)
  @IsNumber(
    { maxDecimalPlaces: 4, allowNaN: false, allowInfinity: false },
    { message: MESSAGES.manualDecimals },
  )
  @Min(EXCHANGE_RATE_RANGE.min, { message: MESSAGES.manualRange })
  @Max(EXCHANGE_RATE_RANGE.max, { message: MESSAGES.manualRange })
  manualRate: number | null = null;
}
