import { ApiProperty } from '@nestjs/swagger';
import { CRUISE_TYPES, type CruiseType } from '@atlas/shared';
import type {
  CabinCategory,
  CabinCategoryListResponse,
  MediaFile,
  Ship,
  ShipImage,
  ShipListResponse,
  ShipSummary,
} from '@atlas/shared';
import { PaginationMetaDto } from '../../../shared/catalog/catalog-response.dto.js';

export class ShipCruiseLineDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() isActive!: boolean;
}

export class ShipImageResponseDto implements ShipImage {
  @ApiProperty({ type: Object, description: 'Archivo de la biblioteca.' }) media!: MediaFile;
  @ApiProperty() isCover!: boolean;
}

export class ShipSummaryDto implements ShipSummary {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ type: ShipCruiseLineDto }) cruiseLine!: ShipCruiseLineDto;
  @ApiProperty({ enum: CRUISE_TYPES }) cruiseType!: CruiseType;
  @ApiProperty({ type: Object, nullable: true }) cover!: MediaFile | null;
  @ApiProperty() imageCount!: number;
  @ApiProperty({ description: 'Sin categorías activas no aparece en el selector (D-36).' })
  activeCabinCategoryCount!: number;
  @ApiProperty({ type: Number, nullable: true, description: 'Calculado por la base.' })
  spaceRatio!: number | null;
  @ApiProperty() isActive!: boolean;
  @ApiProperty() updatedAt!: string;
}

export class ShipListResponseDto implements ShipListResponse {
  @ApiProperty({ type: [ShipSummaryDto] }) data!: ShipSummaryDto[];
  @ApiProperty({ type: PaginationMetaDto }) meta!: PaginationMetaDto;
}

export class ShipDto extends ShipSummaryDto implements Ship {
  @ApiProperty() description!: string;
  @ApiProperty({ type: String, nullable: true }) videoUrl!: string | null;
  @ApiProperty() yearBuilt!: number;
  @ApiProperty({ type: Number, nullable: true }) yearRenovated!: number | null;
  @ApiProperty({ type: Number, nullable: true, description: 'Null en fluviales (D-86).' })
  tonnage!: number | null;
  @ApiProperty() maxPassengers!: number;
  @ApiProperty({ type: Number, nullable: true }) totalCabins!: number | null;
  @ApiProperty({ type: Number, nullable: true }) crew!: number | null;
  @ApiProperty({ type: String, nullable: true }) lengthFt!: string | null;
  @ApiProperty({ type: String, nullable: true }) beamFt!: string | null;
  @ApiProperty({ type: String, nullable: true }) flag!: string | null;
  @ApiProperty({ type: [ShipImageResponseDto] }) images!: ShipImageResponseDto[];
}

export class CabinCategoryDto implements CabinCategory {
  @ApiProperty() id!: string;
  @ApiProperty() shipId!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ type: String, nullable: true }) description!: string | null;
  @ApiProperty({ type: String, nullable: true }) sizeMinM2!: string | null;
  @ApiProperty({ type: String, nullable: true }) sizeMaxM2!: string | null;
  @ApiProperty({ type: Object, nullable: true }) media!: MediaFile | null;
  @ApiProperty() sortOrder!: number;
  @ApiProperty() isActive!: boolean;
  @ApiProperty() updatedAt!: string;
}

export class CabinCategoryListResponseDto implements CabinCategoryListResponse {
  @ApiProperty({ type: [CabinCategoryDto] }) data!: CabinCategoryDto[];
}
