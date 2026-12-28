import { ApiProperty } from '@nestjs/swagger';
import type { CatalogOption, CatalogOptionsResponse, PaginationMeta } from '@atlas/shared';

export class PaginationMetaDto implements PaginationMeta {
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
  @ApiProperty() totalItems!: number;
  @ApiProperty() totalPages!: number;
}

export class CatalogOptionDto implements CatalogOption {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
}

export class CatalogOptionsResponseDto implements CatalogOptionsResponse {
  @ApiProperty({ type: [CatalogOptionDto] }) data!: CatalogOptionDto[];
}
