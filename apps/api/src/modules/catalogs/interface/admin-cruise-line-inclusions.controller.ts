import { Body, Controller, Get, Header, Param, Put, Req } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { PermissionKey } from '@atlas/shared';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator.js';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator.js';
import { actorFrom } from '../../../shared/http/actor.js';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import { ListCruiseLineInclusionsUseCase } from '../application/list-cruise-line-inclusions.use-case.js';
import { SaveCruiseLineInclusionsUseCase } from '../application/save-cruise-line-inclusions.use-case.js';
import { SaveCruiseLineInclusionsDto } from './inclusion-items.dto.js';
import { CruiseLineInclusionsResponseDto } from './inclusion-items-response.dto.js';
import { toCruiseLineInclusionDto } from './inclusion-items.mapper.js';

/** D-35 · Ítems habituales de la naviera (se precargan en sus paquetes nuevos). */
@ApiTags('admin-cruise-lines')
@Controller('admin/cruise-lines/:cruiseLineId/inclusions')
export class AdminCruiseLineInclusionsController {
  constructor(
    private readonly listInclusions: ListCruiseLineInclusionsUseCase,
    private readonly saveInclusions: SaveCruiseLineInclusionsUseCase,
  ) {}

  /** El formulario del paquete los lee al elegir el barco. */
  @Get()
  @RequirePermission(
    PermissionKey.CATALOGS_MANAGE,
    PermissionKey.PACKAGES_CREATE,
    PermissionKey.PACKAGES_EDIT,
  )
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: CruiseLineInclusionsResponseDto })
  async list(
    @Param('cruiseLineId') cruiseLineId: string,
  ): Promise<CruiseLineInclusionsResponseDto> {
    return {
      data: (await this.listInclusions.execute(cruiseLineId)).map(toCruiseLineInclusionDto),
    };
  }

  @Put()
  @RequirePermission(PermissionKey.CATALOGS_MANAGE)
  @ApiOkResponse({ type: CruiseLineInclusionsResponseDto })
  async save(
    @Param('cruiseLineId') cruiseLineId: string,
    @Body() dto: SaveCruiseLineInclusionsDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<CruiseLineInclusionsResponseDto> {
    const rows = await this.saveInclusions.execute(
      cruiseLineId,
      dto.items,
      actorFrom(user, request),
    );
    return { data: rows.map(toCruiseLineInclusionDto) };
  }
}
