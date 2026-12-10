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
  Req,
} from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { PermissionKey } from '@atlas/shared';
import { CatalogActiveDto, CatalogOrderDto } from '../../../shared/catalog/catalog.dto.js';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator.js';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator.js';
import { actorFrom } from '../../../shared/http/actor.js';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import { CreateCabinCategoryUseCase } from '../application/create-cabin-category.use-case.js';
import { DeleteCabinCategoryUseCase } from '../application/delete-cabin-category.use-case.js';
import { ListCabinCategoriesUseCase } from '../application/list-cabin-categories.use-case.js';
import { ReorderCabinCategoriesUseCase } from '../application/reorder-cabin-categories.use-case.js';
import { SetCabinCategoryActiveUseCase } from '../application/set-cabin-category-active.use-case.js';
import { UpdateCabinCategoryUseCase } from '../application/update-cabin-category.use-case.js';
import { SaveCabinCategoryDto } from './ships.dto.js';
import { CabinCategoryDto, CabinCategoryListResponseDto } from './ships-response.dto.js';
import { toCabinCategoryDto } from './ships.mapper.js';

/** HU-CRU-03 · Categorías de cabina, dentro de la ficha del barco. Exige `catalogs.manage`. */
@ApiTags('admin-cabin-categories')
@RequirePermission(PermissionKey.CATALOGS_MANAGE)
@Controller('admin/ships/:shipId/cabin-categories')
export class AdminCabinCategoriesController {
  constructor(
    private readonly listCategories: ListCabinCategoriesUseCase,
    private readonly createCategory: CreateCabinCategoryUseCase,
    private readonly updateCategory: UpdateCabinCategoryUseCase,
    private readonly setActive: SetCabinCategoryActiveUseCase,
    private readonly deleteCategory: DeleteCabinCategoryUseCase,
    private readonly reorderCategories: ReorderCabinCategoriesUseCase,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: CabinCategoryListResponseDto })
  async list(@Param('shipId') shipId: string): Promise<CabinCategoryListResponseDto> {
    return { data: (await this.listCategories.execute(shipId)).map(toCabinCategoryDto) };
  }

  @Post()
  @ApiOkResponse({ type: CabinCategoryDto })
  async create(
    @Param('shipId') shipId: string,
    @Body() dto: SaveCabinCategoryDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<CabinCategoryDto> {
    return toCabinCategoryDto(
      await this.createCategory.execute(shipId, dto, actorFrom(user, request)),
    );
  }

  /** Va antes de `:id` para que `order` no se lea como un id. */
  @Put('order')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  reorder(
    @Param('shipId') shipId: string,
    @Body() dto: CatalogOrderDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<void> {
    return this.reorderCategories.execute(shipId, dto.ids, actorFrom(user, request));
  }

  @Put(':id')
  @ApiOkResponse({ type: CabinCategoryDto })
  async update(
    @Param('shipId') shipId: string,
    @Param('id') id: string,
    @Body() dto: SaveCabinCategoryDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<CabinCategoryDto> {
    return toCabinCategoryDto(
      await this.updateCategory.execute(shipId, id, dto, actorFrom(user, request)),
    );
  }

  @Patch(':id/active')
  @ApiOkResponse({ type: CabinCategoryDto })
  async active(
    @Param('shipId') shipId: string,
    @Param('id') id: string,
    @Body() dto: CatalogActiveDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<CabinCategoryDto> {
    return toCabinCategoryDto(
      await this.setActive.execute(shipId, id, dto.isActive, actorFrom(user, request)),
    );
  }

  /** Criterio 2: con tarifas responde 409 "Está en uso en N paquetes; puedes desactivarla". */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(
    @Param('shipId') shipId: string,
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<void> {
    return this.deleteCategory.execute(shipId, id, actorFrom(user, request));
  }
}
