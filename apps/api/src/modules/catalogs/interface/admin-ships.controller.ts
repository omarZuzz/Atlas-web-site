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
import { CatalogActiveDto, toCatalogListFilter } from '../../../shared/catalog/catalog.dto.js';
import { CatalogOptionsResponseDto } from '../../../shared/catalog/catalog-response.dto.js';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator.js';
import { GetShipPreviewUseCase } from '../application/get-ship-preview.use-case.js';
import { ShipPreviewDto } from './ship-preview.dto.js';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator.js';
import { actorFrom } from '../../../shared/http/actor.js';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import { CreateShipUseCase } from '../application/create-ship.use-case.js';
import { DeleteShipUseCase } from '../application/delete-ship.use-case.js';
import { GetShipUseCase } from '../application/get-ship.use-case.js';
import { ListShipOptionsUseCase } from '../application/list-ship-options.use-case.js';
import { ListShipsUseCase } from '../application/list-ships.use-case.js';
import { SetShipActiveUseCase } from '../application/set-ship-active.use-case.js';
import { UpdateShipUseCase } from '../application/update-ship.use-case.js';
import { SaveShipDto, ShipListQueryDto, ShipOptionsQueryDto } from './ships.dto.js';
import { ShipDto, ShipListResponseDto } from './ships-response.dto.js';
import { toShipDto, toShipSummaryDto } from './ships.mapper.js';

/** HU-CRU-02 · Barcos. Exige `catalogs.manage` salvo el selector. */
@ApiTags('admin-ships')
@RequirePermission(PermissionKey.CATALOGS_MANAGE)
@Controller('admin/ships')
export class AdminShipsController {
  constructor(
    private readonly getPreview: GetShipPreviewUseCase,
    private readonly listShips: ListShipsUseCase,
    private readonly listOptions: ListShipOptionsUseCase,
    private readonly getShip: GetShipUseCase,
    private readonly createShip: CreateShipUseCase,
    private readonly updateShip: UpdateShipUseCase,
    private readonly setActive: SetShipActiveUseCase,
    private readonly deleteShip: DeleteShipUseCase,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: ShipListResponseDto })
  async list(@Query() query: ShipListQueryDto): Promise<ShipListResponseDto> {
    const { items, totalItems } = await this.listShips.execute({
      ...toCatalogListFilter(query),
      cruiseLineId: query.cruiseLineId,
    });
    return {
      data: items.map(toShipSummaryDto),
      meta: buildPaginationMeta(query.page, query.pageSize, totalItems),
    };
  }

  /** D-36: activos, de naviera activa y con al menos una categoría activa. */
  @Get('options')
  @RequirePermission(
    PermissionKey.CATALOGS_MANAGE,
    PermissionKey.PACKAGES_CREATE,
    PermissionKey.PACKAGES_EDIT,
  )
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: CatalogOptionsResponseDto })
  async options(@Query() query: ShipOptionsQueryDto): Promise<CatalogOptionsResponseDto> {
    const ships = await this.listOptions.execute(query.cruiseLineId);
    return { data: ships.map(({ id, name }) => ({ id, name })) };
  }

  /** HU-CRU-10 · criterio 1: vista previa para el formulario del paquete. */
  @Get(':id/preview')
  @RequirePermission(
    PermissionKey.CATALOGS_MANAGE,
    PermissionKey.PACKAGES_CREATE,
    PermissionKey.PACKAGES_EDIT,
  )
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: ShipPreviewDto })
  preview(@Param('id') id: string): Promise<ShipPreviewDto> {
    return this.getPreview.execute(id);
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: ShipDto })
  async get(@Param('id') id: string): Promise<ShipDto> {
    return toShipDto(await this.getShip.execute(id));
  }

  @Post()
  @ApiOkResponse({ type: ShipDto })
  async create(
    @Body() dto: SaveShipDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<ShipDto> {
    return toShipDto(await this.createShip.execute(dto, actorFrom(user, request)));
  }

  @Put(':id')
  @ApiOkResponse({ type: ShipDto })
  async update(
    @Param('id') id: string,
    @Body() dto: SaveShipDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<ShipDto> {
    return toShipDto(await this.updateShip.execute(id, dto, actorFrom(user, request)));
  }

  @Patch(':id/active')
  @ApiOkResponse({ type: ShipDto })
  async active(
    @Param('id') id: string,
    @Body() dto: CatalogActiveDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<ShipDto> {
    return toShipDto(await this.setActive.execute(id, dto.isActive, actorFrom(user, request)));
  }

  /** En uso por paquetes: 409 "Está en uso en N paquetes; puedes desactivarlo". */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<void> {
    return this.deleteShip.execute(id, actorFrom(user, request));
  }
}
