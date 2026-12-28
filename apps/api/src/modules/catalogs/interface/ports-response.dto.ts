import { ApiProperty } from '@nestjs/swagger';
import type {
  MediaFile,
  Port,
  PortListResponse,
  PortOption,
  PortOptionsResponse,
} from '@atlas/shared';
import { PaginationMetaDto } from '../../../shared/catalog/catalog-response.dto.js';

export class PortDto implements Port {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() countryCode!: string;
  @ApiProperty({ type: String, nullable: true }) shortDescription!: string | null;
  @ApiProperty({ type: String, nullable: true }) mapUrl!: string | null;
  @ApiProperty({ type: [Object], description: 'En el orden del carrusel.' }) images!: MediaFile[];
  @ApiProperty() isActive!: boolean;
  @ApiProperty() updatedAt!: string;
}

export class PortListResponseDto implements PortListResponse {
  @ApiProperty({ type: [PortDto] }) data!: PortDto[];
  @ApiProperty({ type: PaginationMetaDto }) meta!: PaginationMetaDto;
}

export class PortOptionDto implements PortOption {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() countryCode!: string;
}

export class PortOptionsResponseDto implements PortOptionsResponse {
  @ApiProperty({ type: [PortOptionDto] }) data!: PortOptionDto[];
}
