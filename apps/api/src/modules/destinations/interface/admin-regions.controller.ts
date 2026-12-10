import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { buildPaginationMeta, PermissionKey } from '@atlas/shared';
import {
  CatalogActiveDto,
  CatalogListQueryDto,
  CatalogOrderDto,
  toCatalogListFilter,
} from '../../../shared/catalog/catalog.dto.js';
import { CatalogOptionsResponseDto } from '../../../shared/catalog/catalog-response.dto.js';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator.js';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator.js';
import { actorFrom as actor } from '../../../shared/http/actor.js';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import { CreateRegionUseCase } from '../application/create-region.use-case.js';
import { DeleteRegionUseCase } from '../application/delete-region.use-case.js';
import { GetRegionUseCase } from '../application/get-region.use-case.js';
import { ListRegionOptionsUseCase } from '../application/list-region-options.use-case.js';
import { ListRegionsUseCase } from '../application/list-regions.use-case.js';
import { ReorderRegionsUseCase } from '../application/reorder-regions.use-case.js';
import { SetRegionActiveUseCase } from '../application/set-region-active.use-case.js';
import { UpdateRegionUseCase } from '../application/update-region.use-case.js';
import { SaveRegionDto } from './destinations.dto.js';
import { RegionDto, RegionListResponseDto } from './destinations-response.dto.js';
import { toRegionDto } from './destinations.mapper.js';

/** HU-CRU-09 · Regiones de destino. Exige `catalogs.manage` salvo el selector. */
@ApiTags('admin-regions')
@RequirePermission(PermissionKey.CATALOGS_MANAGE)
@Controller('admin/regions')
export class AdminRegionsController {
  constructor(
    private readonly listRegions: ListRegionsUseCase,
    private readonly listOptions: ListRegionOptionsUseCase,
    private readonly getRegion: GetRegionUseCase,
    private readonly createRegion: CreateRegionUseCase,
    private readonly updateRegion: UpdateRegionUseCase,
    private readonly setActive: SetRegionActiveUseCase,
    private readonly deleteRegion: DeleteRegionUseCase,
    private readonly reorderRegions: ReorderRegionsUseCase,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: RegionListResponseDto })
  async list(@Query() query: CatalogListQueryDto): Promise<RegionListResponseDto> {
    const { items, totalItems } = await this.listRegions.execute(toCatalogListFilter(query));
    return {
      data: items.map(toRegionDto),
      meta: buildPaginationMeta(query.page, query.pageSize, totalItems),
    };
  }

  /** Solo activas, para el formulario del paquete (también con `packages.create` o `.edit`). */
  @Get('options')
  @RequirePermission(
    PermissionKey.CATALOGS_MANAGE,
    PermissionKey.PACKAGES_CREATE,
    PermissionKey.PACKAGES_EDIT,
  )
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: CatalogOptionsResponseDto })
  async options(): Promise<CatalogOptionsResponseDto> {
    const regions = await this.listOptions.execute();
    return { data: regions.map(({ id, name }) => ({ id, name })) };
  }

  @Put('order')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  reorder(
    @Body() dto: CatalogOrderDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<void> {
    return this.reorderRegions.execute(dto.ids, actor(user, request));
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: RegionDto })
  async get(@Param('id') id: string): Promise<RegionDto> {
    return toRegionDto(await this.getRegion.execute(id));
  }

  @Post()
  @ApiOkResponse({ type: RegionDto })
  async create(
    @Body() dto: SaveRegionDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<RegionDto> {
    return toRegionDto(await this.createRegion.execute(dto, actor(user, request)));
  }

  @Put(':id')
  @ApiOkResponse({ type: RegionDto })
  async update(
    @Param('id') id: string,
    @Body() dto: SaveRegionDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<RegionDto> {
    return toRegionDto(await this.updateRegion.execute(id, dto, actor(user, request)));
  }

  @Patch(':id/active')
  @ApiOkResponse({ type: RegionDto })
  async active(
    @Param('id') id: string,
    @Body() dto: CatalogActiveDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<RegionDto> {
    return toRegionDto(await this.setActive.execute(id, dto.isActive, actor(user, request)));
  }

  /** 409 "Está en uso en N paquetes; puedes desactivarla" (criterio 1). */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<void> {
    return this.deleteRegion.execute(id, actor(user, request));
  }
}
