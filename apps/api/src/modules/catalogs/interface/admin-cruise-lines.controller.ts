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
import { CatalogOptionsResponseDto } from '../../../shared/catalog/catalog-response.dto.js';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator.js';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator.js';
import { actorFrom } from '../../../shared/http/actor.js';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import { CreateCruiseLineUseCase } from '../application/create-cruise-line.use-case.js';
import { DeleteCruiseLineUseCase } from '../application/delete-cruise-line.use-case.js';
import { GetCruiseLineUseCase } from '../application/get-cruise-line.use-case.js';
import { ListCruiseLineOptionsUseCase } from '../application/list-cruise-line-options.use-case.js';
import { ListCruiseLinesUseCase } from '../application/list-cruise-lines.use-case.js';
import { SetCruiseLineActiveUseCase } from '../application/set-cruise-line-active.use-case.js';
import { UpdateCruiseLineUseCase } from '../application/update-cruise-line.use-case.js';
import { SaveCruiseLineDto } from './cruise-lines.dto.js';
import { CruiseLineDto, CruiseLineListResponseDto } from './cruise-lines-response.dto.js';
import { toCruiseLineDto } from './cruise-lines.mapper.js';

/** HU-CRU-01 · Navieras. Exige `catalogs.manage` salvo el selector. */
@ApiTags('admin-cruise-lines')
@RequirePermission(PermissionKey.CATALOGS_MANAGE)
@Controller('admin/cruise-lines')
export class AdminCruiseLinesController {
  constructor(
    private readonly listLines: ListCruiseLinesUseCase,
    private readonly listOptions: ListCruiseLineOptionsUseCase,
    private readonly getLine: GetCruiseLineUseCase,
    private readonly createLine: CreateCruiseLineUseCase,
    private readonly updateLine: UpdateCruiseLineUseCase,
    private readonly setActive: SetCruiseLineActiveUseCase,
    private readonly deleteLine: DeleteCruiseLineUseCase,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: CruiseLineListResponseDto })
  async list(@Query() query: CatalogListQueryDto): Promise<CruiseLineListResponseDto> {
    const { items, totalItems } = await this.listLines.execute(toCatalogListFilter(query));
    return {
      data: items.map(toCruiseLineDto),
      meta: buildPaginationMeta(query.page, query.pageSize, totalItems),
    };
  }

  /** Criterio 4: solo activas (selector de barcos y del paquete). */
  @Get('options')
  @RequirePermission(
    PermissionKey.CATALOGS_MANAGE,
    PermissionKey.PACKAGES_CREATE,
    PermissionKey.PACKAGES_EDIT,
  )
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: CatalogOptionsResponseDto })
  async options(): Promise<CatalogOptionsResponseDto> {
    const lines = await this.listOptions.execute();
    return { data: lines.map(({ id, name }) => ({ id, name })) };
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: CruiseLineDto })
  async get(@Param('id') id: string): Promise<CruiseLineDto> {
    return toCruiseLineDto(await this.getLine.execute(id));
  }

  @Post()
  @ApiOkResponse({ type: CruiseLineDto })
  async create(
    @Body() dto: SaveCruiseLineDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<CruiseLineDto> {
    return toCruiseLineDto(await this.createLine.execute(dto, actorFrom(user, request)));
  }

  @Put(':id')
  @ApiOkResponse({ type: CruiseLineDto })
  async update(
    @Param('id') id: string,
    @Body() dto: SaveCruiseLineDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<CruiseLineDto> {
    return toCruiseLineDto(await this.updateLine.execute(id, dto, actorFrom(user, request)));
  }

  @Patch(':id/active')
  @ApiOkResponse({ type: CruiseLineDto })
  async active(
    @Param('id') id: string,
    @Body() dto: CatalogActiveDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<CruiseLineDto> {
    return toCruiseLineDto(
      await this.setActive.execute(id, dto.isActive, actorFrom(user, request)),
    );
  }

  /** Criterio 3: con barcos responde 409 "Tiene N barcos; puedes desactivarla". */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<void> {
    return this.deleteLine.execute(id, actorFrom(user, request));
  }
}
