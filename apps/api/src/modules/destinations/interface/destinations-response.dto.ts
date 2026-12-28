import { ApiProperty } from '@nestjs/swagger';
import type {
  Region,
  RegionListResponse,
  SpecialEvent,
  SpecialEventListResponse,
} from '@atlas/shared';
import { PaginationMetaDto } from '../../../shared/catalog/catalog-response.dto.js';

export class RegionDto implements Region {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() sortOrder!: number;
  @ApiProperty() isActive!: boolean;
  @ApiProperty() updatedAt!: string;
}

export class RegionListResponseDto implements RegionListResponse {
  @ApiProperty({ type: [RegionDto] }) data!: RegionDto[];
  @ApiProperty({ type: PaginationMetaDto }) meta!: PaginationMetaDto;
}

export class SpecialEventDto implements SpecialEvent {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() slug!: string;
  @ApiProperty({ type: String, nullable: true }) startsOn!: string | null;
  @ApiProperty({ type: String, nullable: true }) endsOn!: string | null;
  @ApiProperty() isActive!: boolean;
  @ApiProperty({ description: 'La fecha de fin ya pasó.' }) isExpired!: boolean;
  @ApiProperty() updatedAt!: string;
}

export class SpecialEventListResponseDto implements SpecialEventListResponse {
  @ApiProperty({ type: [SpecialEventDto] }) data!: SpecialEventDto[];
  @ApiProperty({ type: PaginationMetaDto }) meta!: PaginationMetaDto;
}
