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
import { actorFrom as actor } from '../../../shared/http/actor.js';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import { CreateSpecialEventUseCase } from '../application/create-special-event.use-case.js';
import { DeleteSpecialEventUseCase } from '../application/delete-special-event.use-case.js';
import { GetSpecialEventUseCase } from '../application/get-special-event.use-case.js';
import { ListSpecialEventOptionsUseCase } from '../application/list-special-event-options.use-case.js';
import { ListSpecialEventsUseCase } from '../application/list-special-events.use-case.js';
import { SetSpecialEventActiveUseCase } from '../application/set-special-event-active.use-case.js';
import { UpdateSpecialEventUseCase } from '../application/update-special-event.use-case.js';
import { SaveSpecialEventDto } from './destinations.dto.js';
import { SpecialEventDto, SpecialEventListResponseDto } from './destinations-response.dto.js';
import { toSpecialEventDto } from './destinations.mapper.js';

/** HU-CRU-09 · Eventos especiales. Exige `catalogs.manage` salvo el selector. */
@ApiTags('admin-special-events')
@RequirePermission(PermissionKey.CATALOGS_MANAGE)
@Controller('admin/special-events')
export class AdminSpecialEventsController {
  constructor(
    private readonly listEvents: ListSpecialEventsUseCase,
    private readonly listOptions: ListSpecialEventOptionsUseCase,
    private readonly getEvent: GetSpecialEventUseCase,
    private readonly createEvent: CreateSpecialEventUseCase,
    private readonly updateEvent: UpdateSpecialEventUseCase,
    private readonly setActive: SetSpecialEventActiveUseCase,
    private readonly deleteEvent: DeleteSpecialEventUseCase,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: SpecialEventListResponseDto })
  async list(@Query() query: CatalogListQueryDto): Promise<SpecialEventListResponseDto> {
    const { items, totalItems } = await this.listEvents.execute(toCatalogListFilter(query));
    const now = new Date();
    return {
      data: items.map((event) => toSpecialEventDto(event, now)),
      meta: buildPaginationMeta(query.page, query.pageSize, totalItems),
    };
  }

  /** Criterio 2: solo activos y no vencidos, para el formulario del paquete. */
  @Get('options')
  @RequirePermission(
    PermissionKey.CATALOGS_MANAGE,
    PermissionKey.PACKAGES_CREATE,
    PermissionKey.PACKAGES_EDIT,
  )
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: CatalogOptionsResponseDto })
  async options(): Promise<CatalogOptionsResponseDto> {
    const events = await this.listOptions.execute();
    return { data: events.map(({ id, name }) => ({ id, name })) };
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: SpecialEventDto })
  async get(@Param('id') id: string): Promise<SpecialEventDto> {
    return toSpecialEventDto(await this.getEvent.execute(id));
  }

  @Post()
  @ApiOkResponse({ type: SpecialEventDto })
  async create(
    @Body() dto: SaveSpecialEventDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<SpecialEventDto> {
    return toSpecialEventDto(await this.createEvent.execute(dto, actor(user, request)));
  }

  @Put(':id')
  @ApiOkResponse({ type: SpecialEventDto })
  async update(
    @Param('id') id: string,
    @Body() dto: SaveSpecialEventDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<SpecialEventDto> {
    return toSpecialEventDto(await this.updateEvent.execute(id, dto, actor(user, request)));
  }

  @Patch(':id/active')
  @ApiOkResponse({ type: SpecialEventDto })
  async active(
    @Param('id') id: string,
    @Body() dto: CatalogActiveDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<SpecialEventDto> {
    return toSpecialEventDto(await this.setActive.execute(id, dto.isActive, actor(user, request)));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<void> {
    return this.deleteEvent.execute(id, actor(user, request));
  }
}
