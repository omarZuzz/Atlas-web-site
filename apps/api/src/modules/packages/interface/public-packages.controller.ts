import { Controller, Get, Header, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import {
  buildPaginationMeta,
  type PublicPackageFilters,
  type PublicPackageListResponse,
  type PublicPackageResponse,
} from '@atlas/shared';
import { Public } from '../../../shared/decorators/public.decorator.js';
import { GetPublicPackageFiltersUseCase } from '../application/get-public-package-filters.use-case.js';
import { GetPublicPackageUseCase } from '../application/get-public-package.use-case.js';
import { ListPublicPackagesUseCase } from '../application/list-public-packages.use-case.js';
import {
  PublicPackageFiltersDto,
  PublicPackageListQueryDto,
  PublicPackageListResponseDto,
  PublicPackageResponseDto,
} from './public-packages.dto.js';

/** Paquetes publicados para el sitio público (D-77). Sin sesión y solo lectura. */
@ApiTags('packages')
@Public()
@Controller('packages')
export class PublicPackagesController {
  constructor(
    private readonly listPackages: ListPublicPackagesUseCase,
    private readonly getFilters: GetPublicPackageFiltersUseCase,
    private readonly getPackage: GetPublicPackageUseCase,
  ) {}

  @Get()
  @Header('Cache-Control', 'public, max-age=60')
  @ApiOkResponse({ type: PublicPackageListResponseDto })
  async list(@Query() query: PublicPackageListQueryDto): Promise<PublicPackageListResponse> {
    const { items, totalItems } = await this.listPackages.execute({
      ...query,
      region: query.region?.trim() || undefined,
      cruiseLineId: query.cruiseLineId?.trim() || undefined,
    });
    return { data: items, meta: buildPaginationMeta(query.page, query.pageSize, totalItems) };
  }

  /** Antes de `:slug` para que "filters" no se lea como un slug. */
  @Get('filters')
  @Header('Cache-Control', 'public, max-age=60')
  @ApiOkResponse({ type: PublicPackageFiltersDto })
  filters(): Promise<PublicPackageFilters> {
    return this.getFilters.execute();
  }

  @Get(':slug')
  @Header('Cache-Control', 'public, max-age=60')
  @ApiOkResponse({ type: PublicPackageResponseDto })
  detail(@Param('slug') slug: string): Promise<PublicPackageResponse> {
    return this.getPackage.execute(slug);
  }
}
