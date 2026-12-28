import { Body, Controller, Get, Header, Put, Req } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { PermissionKey } from '@atlas/shared';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator.js';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator.js';
import { actorFrom } from '../../../shared/http/actor.js';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import type { ConditionTemplateRecord } from '../domain/condition-template.js';
import { GetGeneralConditionTemplateUseCase } from '../application/get-general-condition-template.use-case.js';
import { SaveGeneralConditionTemplateUseCase } from '../application/save-general-condition-template.use-case.js';
import {
  ConditionTemplateDto,
  GeneralConditionTemplateResponseDto,
  SaveConditionTemplateDto,
} from './condition-template.dto.js';

const toDto = (template: ConditionTemplateRecord): ConditionTemplateDto => ({
  id: template.id,
  body: template.body,
  updatedAt: template.updatedAt.toISOString(),
});

/** HU-CRU-08 · D-44: la única plantilla general de condiciones. */
@ApiTags('admin-condition-template')
@Controller('admin/condition-template')
export class AdminConditionTemplateController {
  constructor(
    private readonly getTemplate: GetGeneralConditionTemplateUseCase,
    private readonly saveTemplate: SaveGeneralConditionTemplateUseCase,
  ) {}

  /** También para quien crea o edita paquetes: el formulario la precarga. */
  @Get()
  @RequirePermission(
    PermissionKey.CATALOGS_MANAGE,
    PermissionKey.PACKAGES_CREATE,
    PermissionKey.PACKAGES_EDIT,
  )
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: GeneralConditionTemplateResponseDto })
  async get(): Promise<GeneralConditionTemplateResponseDto> {
    const template = await this.getTemplate.execute();
    return { data: template ? toDto(template) : null };
  }

  @Put()
  @RequirePermission(PermissionKey.CATALOGS_MANAGE)
  @ApiOkResponse({ type: ConditionTemplateDto })
  async save(
    @Body() dto: SaveConditionTemplateDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<ConditionTemplateDto> {
    return toDto(await this.saveTemplate.execute(dto.body, actorFrom(user, request)));
  }
}
