import { ApiProperty } from '@nestjs/swagger';
import {
  PENALTY_TYPES,
  type CancellationPolicy,
  type CancellationPolicyListResponse,
  type CancellationTier,
  type CruiseLine,
  type CruiseLineListResponse,
  type MediaFile,
  type PenaltyType,
} from '@atlas/shared';
import { PaginationMetaDto } from '../../../shared/catalog/catalog-response.dto.js';

export class CruiseLineDto implements CruiseLine {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ type: Object, nullable: true, description: 'Archivo de la biblioteca.' })
  logo!: MediaFile | null;
  @ApiProperty({ type: String, nullable: true }) tipsPrepaidPerNightUsd!: string | null;
  @ApiProperty({ type: String, nullable: true }) tipsOnboardPerNightUsd!: string | null;
  @ApiProperty({ type: String, nullable: true }) tipsNotes!: string | null;
  @ApiProperty() isActive!: boolean;
  @ApiProperty() shipCount!: number;
  @ApiProperty() updatedAt!: string;
}

export class CruiseLineListResponseDto implements CruiseLineListResponse {
  @ApiProperty({ type: [CruiseLineDto] }) data!: CruiseLineDto[];
  @ApiProperty({ type: PaginationMetaDto }) meta!: PaginationMetaDto;
}

export class CancellationTierResponseDto implements CancellationTier {
  @ApiProperty() daysBeforeMin!: number;
  @ApiProperty({ type: Number, nullable: true }) daysBeforeMax!: number | null;
  @ApiProperty({ enum: PENALTY_TYPES }) penaltyType!: PenaltyType;
  @ApiProperty() penaltyValue!: string;
}

export class CancellationPolicyDto implements CancellationPolicy {
  @ApiProperty() id!: string;
  @ApiProperty() cruiseLineId!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ type: Number, nullable: true }) minNights!: number | null;
  @ApiProperty({ type: Number, nullable: true }) maxNights!: number | null;
  @ApiProperty() isActive!: boolean;
  @ApiProperty({ type: [CancellationTierResponseDto] }) tiers!: CancellationTierResponseDto[];
  @ApiProperty() updatedAt!: string;
}

export class CancellationPolicyListResponseDto implements CancellationPolicyListResponse {
  @ApiProperty({ type: [CancellationPolicyDto] }) data!: CancellationPolicyDto[];
}
