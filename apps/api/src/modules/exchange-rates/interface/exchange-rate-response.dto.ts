import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  CLP_ROUNDINGS,
  type ClpRounding,
  type CurrentExchangeRate,
  type ExchangeRateCurrentResponse,
  type ExchangeSettings,
  type ExchangeRateHistoryItem,
  type ExchangeRateHistoryResponse,
  type PaginationMeta,
  type SyncExchangeRateResponse,
} from '@atlas/shared';

export class SyncExchangeRateResponseDto implements SyncExchangeRateResponse {
  @ApiProperty({ enum: ['valid', 'invalid', 'skipped'] }) status!: 'valid' | 'invalid' | 'skipped';
  @ApiPropertyOptional({ type: String, nullable: true, example: '950.1200' }) rate!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true, example: 'mindicador.cl' })
  source!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) error!: string | null;
  @ApiProperty({ description: 'Avisos FX_STALE creados en esta ejecución' }) staleAlerts!: number;
}

export class ExchangeRateHistoryItemDto implements ExchangeRateHistoryItem {
  @ApiProperty() id!: string;
  @ApiPropertyOptional({ type: String, nullable: true, example: '950.1200' }) rate!: string | null;
  @ApiProperty({ example: 'mindicador.cl' }) source!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) observedAt!: string | null;
  @ApiProperty() fetchedAt!: string;
  @ApiProperty() isValid!: boolean;
  @ApiPropertyOptional({ type: String, nullable: true }) errorMessage!: string | null;
}

class PaginationMetaDto implements PaginationMeta {
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
  @ApiProperty() totalItems!: number;
  @ApiProperty() totalPages!: number;
}

export class ExchangeRateHistoryResponseDto implements ExchangeRateHistoryResponse {
  @ApiProperty({ type: ExchangeRateHistoryItemDto, isArray: true })
  data!: ExchangeRateHistoryItemDto[];
  @ApiProperty({ type: PaginationMetaDto }) meta!: PaginationMetaDto;
}

export class CurrentExchangeRateDto implements CurrentExchangeRate {
  @ApiProperty({ example: '950.1200' }) rate!: string;
  @ApiProperty({ example: 2 }) spreadPct!: number;
  @ApiProperty({ enum: CLP_ROUNDINGS }) rounding!: ClpRounding;
  @ApiProperty({ description: 'Fecha del indicador o, si es manual, de cuando se guardó' })
  referenceAt!: string;
  @ApiProperty({ example: 'mindicador.cl' }) source!: string;
  @ApiProperty() isManual!: boolean;
}

export class ExchangeSettingsDto implements ExchangeSettings {
  @ApiProperty({ example: 2 }) spreadPct!: number;
  @ApiProperty({ enum: CLP_ROUNDINGS }) rounding!: ClpRounding;
  @ApiPropertyOptional({ type: String, nullable: true, example: null }) manualRate!: string | null;
  @ApiPropertyOptional({ type: CurrentExchangeRateDto, nullable: true })
  current!: CurrentExchangeRateDto | null;
}

export class ExchangeRateCurrentResponseDto implements ExchangeRateCurrentResponse {
  @ApiPropertyOptional({ type: CurrentExchangeRateDto, nullable: true })
  current!: CurrentExchangeRateDto | null;
}
