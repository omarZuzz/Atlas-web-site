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
  toCatalogListFilter,
} from '../../../shared/catalog/catalog.dto.js';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator.js';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator.js';
import { actorFrom } from '../../../shared/http/actor.js';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import { CreatePortUseCase } from '../application/create-port.use-case.js';
import { DeletePortUseCase } from '../application/delete-port.use-case.js';
import { GetPortUseCase } from '../application/get-port.use-case.js';
import { ListPortsUseCase } from '../application/list-ports.use-case.js';
import { SetPortActiveUseCase } from '../application/set-port-active.use-case.js';
import { SuggestPortsUseCase } from '../application/suggest-ports.use-case.js';
import { UpdatePortUseCase } from '../application/update-port.use-case.js';
import { PortSuggestQueryDto, SavePortDto } from './ports.dto.js';
import { PortDto, PortListResponseDto, PortOptionsResponseDto } from './ports-response.dto.js';
import { toPortDto } from './ports.mapper.js';

/** HU-CRU-04 · Puertos. Exige `catalogs.manage` salvo el buscador del itinerario. */
@ApiTags('admin-ports')
@RequirePermission(PermissionKey.CATALOGS_MANAGE)
@Controller('admin/ports')
export class AdminPortsController {
  constructor(
    private readonly listPorts: ListPortsUseCase,
    private readonly suggestPorts: SuggestPortsUseCase,
    private readonly getPort: GetPortUseCase,
    private readonly createPort: CreatePortUseCase,
    private readonly updatePort: UpdatePortUseCase,
    private readonly setActive: SetPortActiveUseCase,
    private readonly deletePort: DeletePortUseCase,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: PortListResponseDto })
  async list(@Query() query: CatalogListQueryDto): Promise<PortListResponseDto> {
    const { items, totalItems } = await this.listPorts.execute(toCatalogListFilter(query));
    return {
      data: items.map(toPortDto),
      meta: buildPaginationMeta(query.page, query.pageSize, totalItems),
    };
  }

  /** Criterio 1: sugerencias de puertos activos para el `PortPicker` del itinerario. */
  @Get('options')
  @RequirePermission(
    PermissionKey.CATALOGS_MANAGE,
    PermissionKey.PACKAGES_CREATE,
    PermissionKey.PACKAGES_EDIT,
  )
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: PortOptionsResponseDto })
  async options(@Query() query: PortSuggestQueryDto): Promise<PortOptionsResponseDto> {
    const ports = await this.suggestPorts.execute(query.search);
    return { data: ports.map(({ id, name, countryCode }) => ({ id, name, countryCode })) };
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: PortDto })
  async get(@Param('id') id: string): Promise<PortDto> {
    return toPortDto(await this.getPort.execute(id));
  }

  @Post()
  @ApiOkResponse({ type: PortDto })
  async create(
    @Body() dto: SavePortDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<PortDto> {
    return toPortDto(await this.createPort.execute(dto, actorFrom(user, request)));
  }

  @Put(':id')
  @ApiOkResponse({ type: PortDto })
  async update(
    @Param('id') id: string,
    @Body() dto: SavePortDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<PortDto> {
    return toPortDto(await this.updatePort.execute(id, dto, actorFrom(user, request)));
  }

  @Patch(':id/active')
  @ApiOkResponse({ type: PortDto })
  async active(
    @Param('id') id: string,
    @Body() dto: CatalogActiveDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<PortDto> {
    return toPortDto(await this.setActive.execute(id, dto.isActive, actorFrom(user, request)));
  }

  /** Criterio 3: en uso responde 409 "Está en uso en N paquetes; puedes desactivarlo". */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<void> {
    return this.deletePort.execute(id, actorFrom(user, request));
  }
}
