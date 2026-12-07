import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { PAGINATION_DEFAULT_PAGE_SIZE, PAGINATION_MAX_PAGE_SIZE } from '@atlas/shared';

/** Query `?page=&pageSize=` reutilizable por cualquier listado. */
export class PaginationQueryDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: PAGINATION_MAX_PAGE_SIZE,
    default: PAGINATION_DEFAULT_PAGE_SIZE,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PAGINATION_MAX_PAGE_SIZE)
  pageSize: number = PAGINATION_DEFAULT_PAGE_SIZE;
}

/** Convierte page/pageSize en skip/take para Prisma. */
export const toSkipTake = ({
  page,
  pageSize,
}: PaginationQueryDto): { skip: number; take: number } => ({
  skip: (page - 1) * pageSize,
  take: pageSize,
});
