import { Body, Controller, Get, Header, Param, Post, Put, Query, Req } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { PermissionKey } from '@atlas/shared';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator.js';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator.js';
import { actorFrom } from '../../../shared/http/actor.js';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import type { HighlightCardView } from '../application/highlight-card-support.js';
import {
  CreateHighlightCardUseCase,
  GetHighlightCardUseCase,
  ListHighlightLibraryUseCase,
  UpdateHighlightCardUseCase,
} from '../application/highlight-cards.use-cases.js';
import {
  HighlightCardDto,
  HighlightCardListResponseDto,
  HighlightLibraryQueryDto,
  SaveHighlightCardDto,
} from './highlight-cards.dto.js';

const toDto = (card: HighlightCardView): HighlightCardDto => ({
  id: card.id,
  title: card.title,
  description: card.description,
  isLibrary: card.isLibrary,
  image: card.image,
  usageCount: card.usageCount,
});

/** HU-CRU-20 · Tarjetas de "Lo mejor del viaje". Se usan desde el paso 6 del paquete. */
@ApiTags('admin-highlight-cards')
@Controller('admin/highlight-cards')
@RequirePermission(
  PermissionKey.CATALOGS_MANAGE,
  PermissionKey.PACKAGES_CREATE,
  PermissionKey.PACKAGES_EDIT,
)
export class AdminHighlightCardsController {
  constructor(
    private readonly listLibrary: ListHighlightLibraryUseCase,
    private readonly getCard: GetHighlightCardUseCase,
    private readonly createCard: CreateHighlightCardUseCase,
    private readonly updateCard: UpdateHighlightCardUseCase,
  ) {}

  /** Criterio 1: la biblioteca, con cuántos paquetes usan cada tarjeta. */
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: HighlightCardListResponseDto })
  async list(@Query() query: HighlightLibraryQueryDto): Promise<HighlightCardListResponseDto> {
    return { data: (await this.listLibrary.execute(query.search)).map(toDto) };
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: HighlightCardDto })
  async get(@Param('id') id: string): Promise<HighlightCardDto> {
    return toDto(await this.getCard.execute(id));
  }

  /** `highlight_card.create`. */
  @Post()
  @ApiOkResponse({ type: HighlightCardDto })
  async create(
    @Body() dto: SaveHighlightCardDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<HighlightCardDto> {
    return toDto(await this.createCard.execute(dto, actorFrom(user, request)));
  }

  /** Criterio 4: cambia la tarjeta en todos los paquetes que la usan (`highlight_card.update`). */
  @Put(':id')
  @ApiOkResponse({ type: HighlightCardDto })
  async update(
    @Param('id') id: string,
    @Body() dto: SaveHighlightCardDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<HighlightCardDto> {
    return toDto(await this.updateCard.execute(id, dto, actorFrom(user, request)));
  }
}
