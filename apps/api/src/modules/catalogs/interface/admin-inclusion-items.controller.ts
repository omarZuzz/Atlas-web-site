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
import { CreateInclusionItemUseCase } from '../application/create-inclusion-item.use-case.js';
import { DeleteInclusionItemUseCase } from '../application/delete-inclusion-item.use-case.js';
import { GetInclusionItemUseCase } from '../application/get-inclusion-item.use-case.js';
import { ListInclusionItemOptionsUseCase } from '../application/list-inclusion-item-options.use-case.js';
import { ListInclusionItemsUseCase } from '../application/list-inclusion-items.use-case.js';
import { QuickCreateInclusionItemUseCase } from '../application/quick-create-inclusion-item.use-case.js';
import { SetInclusionItemActiveUseCase } from '../application/set-inclusion-item-active.use-case.js';
import { UpdateInclusionItemUseCase } from '../application/update-inclusion-item.use-case.js';
import { SaveInclusionItemDto } from './inclusion-items.dto.js';
import {
  InclusionItemDto,
  InclusionItemListResponseDto,
  InclusionItemOptionsResponseDto,
  QuickInclusionItemResponseDto,
} from './inclusion-items-response.dto.js';
import { toInclusionItemDto } from './inclusion-items.mapper.js';

const PACKAGE_EDITORS = [
  PermissionKey.CATALOGS_MANAGE,
  PermissionKey.PACKAGES_CREATE,
  PermissionKey.PACKAGES_EDIT,
] as const;

/** HU-CRU-07 · Ítems "Incluye / No incluye". `catalogs.manage`, salvo selector y alta rápida. */
@ApiTags('admin-inclusion-items')
@RequirePermission(PermissionKey.CATALOGS_MANAGE)
@Controller('admin/inclusion-items')
export class AdminInclusionItemsController {
  constructor(
    private readonly listItems: ListInclusionItemsUseCase,
    private readonly listOptions: ListInclusionItemOptionsUseCase,
    private readonly getItem: GetInclusionItemUseCase,
    private readonly createItem: CreateInclusionItemUseCase,
    private readonly quickCreate: QuickCreateInclusionItemUseCase,
    private readonly updateItem: UpdateInclusionItemUseCase,
    private readonly setActive: SetInclusionItemActiveUseCase,
    private readonly deleteItem: DeleteInclusionItemUseCase,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: InclusionItemListResponseDto })
  async list(@Query() query: CatalogListQueryDto): Promise<InclusionItemListResponseDto> {
    const { items, totalItems } = await this.listItems.execute(toCatalogListFilter(query));
    return {
      data: items.map(toInclusionItemDto),
      meta: buildPaginationMeta(query.page, query.pageSize, totalItems),
    };
  }

  @Get('options')
  @RequirePermission(...PACKAGE_EDITORS)
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: InclusionItemOptionsResponseDto })
  async options(): Promise<InclusionItemOptionsResponseDto> {
    return { data: (await this.listOptions.execute()).map(toInclusionItemDto) };
  }

  /** Criterios 1 a 3: "+ Crear ítem" desde el paquete; si ya existe, devuelve el existente. */
  @Post('quick')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(...PACKAGE_EDITORS)
  @ApiOkResponse({ type: QuickInclusionItemResponseDto })
  async quick(
    @Body() dto: SaveInclusionItemDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<QuickInclusionItemResponseDto> {
    const { item, created } = await this.quickCreate.execute(dto, actorFrom(user, request));
    return { item: toInclusionItemDto(item), created };
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: InclusionItemDto })
  async get(@Param('id') id: string): Promise<InclusionItemDto> {
    return toInclusionItemDto(await this.getItem.execute(id));
  }

  @Post()
  @ApiOkResponse({ type: InclusionItemDto })
  async create(
    @Body() dto: SaveInclusionItemDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<InclusionItemDto> {
    return toInclusionItemDto(await this.createItem.execute(dto, actorFrom(user, request)));
  }

  @Put(':id')
  @ApiOkResponse({ type: InclusionItemDto })
  async update(
    @Param('id') id: string,
    @Body() dto: SaveInclusionItemDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<InclusionItemDto> {
    return toInclusionItemDto(await this.updateItem.execute(id, dto, actorFrom(user, request)));
  }

  @Patch(':id/active')
  @ApiOkResponse({ type: InclusionItemDto })
  async active(
    @Param('id') id: string,
    @Body() dto: CatalogActiveDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<InclusionItemDto> {
    return toInclusionItemDto(
      await this.setActive.execute(id, dto.isActive, actorFrom(user, request)),
    );
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<void> {
    return this.deleteItem.execute(id, actorFrom(user, request));
  }
}
