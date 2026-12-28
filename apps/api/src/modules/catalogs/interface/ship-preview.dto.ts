import { ApiProperty } from '@nestjs/swagger';
import { CRUISE_TYPES, type CruiseType, type ShipPreview } from '@atlas/shared';
import { MediaFileDto } from '../../media/interface/media-response.dto.js';

class ShipPreviewCruiseLineDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ type: MediaFileDto, nullable: true }) logo!: MediaFileDto | null;
}

export class ShipPreviewDto implements ShipPreview {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ type: ShipPreviewCruiseLineDto }) cruiseLine!: ShipPreviewCruiseLineDto;
  @ApiProperty({ type: MediaFileDto, nullable: true }) cover!: MediaFileDto | null;
  @ApiProperty() yearBuilt!: number;
  @ApiProperty({ type: Number, nullable: true }) yearRenovated!: number | null;
  @ApiProperty({ enum: CRUISE_TYPES }) cruiseType!: CruiseType;
  @ApiProperty({ type: Number, nullable: true }) tonnage!: number | null;
  @ApiProperty() maxPassengers!: number;
  @ApiProperty({ type: Number, nullable: true }) spaceRatio!: number | null;
  @ApiProperty() isActive!: boolean;
}
