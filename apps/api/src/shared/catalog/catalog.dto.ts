import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import {
  CATALOG_STATUS_FILTERS,
  PAGINATION_MAX_PAGE_SIZE,
  type CatalogStatusFilter,
} from '@atlas/shared';
import { PaginationQueryDto, toSkipTake } from '../pagination/pagination-query.dto.js';
import { toActiveFilter, type CatalogListFilter } from './catalog-list.js';

/** `?page=&pageSize=&search=&status=` de cualquier listado de catálogo. */
export class CatalogListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Busca en el nombre (sin distinguir mayúsculas ni tildes).' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: CATALOG_STATUS_FILTERS, default: 'all' })
  @IsOptional()
  @IsIn(CATALOG_STATUS_FILTERS, { message: 'El filtro de estado no es válido.' })
  status: CatalogStatusFilter = 'all';
}

export const toCatalogListFilter = (query: CatalogListQueryDto): CatalogListFilter => ({
  search: query.search?.trim() || undefined,
  isActive: toActiveFilter(query.status),
  ...toSkipTake(query),
});

/** PATCH `.../:id/active` */
export class CatalogActiveDto {
  @ApiProperty()
  @IsBoolean({ message: 'Indica si el registro queda activo.' })
  isActive!: boolean;
}

/** PUT `.../order`: todos los ids, en el orden nuevo. */
export class CatalogOrderDto {
  @ApiProperty({ type: [String] })
  @ArrayMinSize(1, { message: 'Indica el orden.' })
  @ArrayMaxSize(PAGINATION_MAX_PAGE_SIZE * 5)
  @ArrayUnique({ message: 'El orden tiene elementos repetidos.' })
  @IsString({ each: true })
  ids!: string[];
}

/** Recorta espacios al inicio y al final de un texto del formulario. */
export const Trim = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));
