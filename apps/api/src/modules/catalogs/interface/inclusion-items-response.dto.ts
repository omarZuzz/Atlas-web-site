import { ApiProperty } from '@nestjs/swagger';
import {
  INCLUSION_ICONS,
  INCLUSION_KINDS,
  INCLUSION_SUGGESTED_TYPES,
  type CruiseLineInclusion,
  type CruiseLineInclusionsResponse,
  type InclusionIcon,
  type InclusionItem,
  type InclusionItemListResponse,
  type InclusionItemOptionsResponse,
  type InclusionKind,
  type InclusionSuggestedType,
  type QuickInclusionItemResponse,
} from '@atlas/shared';
import { PaginationMetaDto } from '../../../shared/catalog/catalog-response.dto.js';

export class InclusionItemDto implements InclusionItem {
  @ApiProperty() id!: string;
  @ApiProperty() label!: string;
  @ApiProperty({ type: String, nullable: true, enum: INCLUSION_ICONS }) icon!: InclusionIcon | null;
  @ApiProperty({ enum: INCLUSION_SUGGESTED_TYPES }) suggestedType!: InclusionSuggestedType;
  @ApiProperty() isActive!: boolean;
  @ApiProperty() updatedAt!: string;
}

export class InclusionItemListResponseDto implements InclusionItemListResponse {
  @ApiProperty({ type: [InclusionItemDto] }) data!: InclusionItemDto[];
  @ApiProperty({ type: PaginationMetaDto }) meta!: PaginationMetaDto;
}

export class InclusionItemOptionsResponseDto implements InclusionItemOptionsResponse {
  @ApiProperty({ type: [InclusionItemDto] }) data!: InclusionItemDto[];
}

export class QuickInclusionItemResponseDto implements QuickInclusionItemResponse {
  @ApiProperty({ type: InclusionItemDto }) item!: InclusionItemDto;
  @ApiProperty({ description: '`false` si el texto ya existía y se devolvió el existente.' })
  created!: boolean;
}

export class CruiseLineInclusionResponseDto implements CruiseLineInclusion {
  @ApiProperty({ type: InclusionItemDto }) item!: InclusionItemDto;
  @ApiProperty({ enum: INCLUSION_KINDS }) kind!: InclusionKind;
  @ApiProperty({ type: String, nullable: true }) detail!: string | null;
}

export class CruiseLineInclusionsResponseDto implements CruiseLineInclusionsResponse {
  @ApiProperty({ type: [CruiseLineInclusionResponseDto] }) data!: CruiseLineInclusionResponseDto[];
}
