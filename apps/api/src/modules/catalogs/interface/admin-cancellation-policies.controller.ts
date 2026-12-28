import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { PermissionKey } from '@atlas/shared';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator.js';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator.js';
import { actorFrom } from '../../../shared/http/actor.js';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import { CreateCancellationPolicyUseCase } from '../application/create-cancellation-policy.use-case.js';
import { DeleteCancellationPolicyUseCase } from '../application/delete-cancellation-policy.use-case.js';
import { ListCancellationPoliciesUseCase } from '../application/list-cancellation-policies.use-case.js';
import { UpdateCancellationPolicyUseCase } from '../application/update-cancellation-policy.use-case.js';
import { SaveCancellationPolicyDto } from './cruise-lines.dto.js';
import {
  CancellationPolicyDto,
  CancellationPolicyListResponseDto,
} from './cruise-lines-response.dto.js';
import { toCancellationPolicyDto } from './cruise-lines.mapper.js';

/** HU-CRU-01 · Políticas de cancelación de la naviera, desde su ficha. */
@ApiTags('admin-cruise-lines')
@RequirePermission(PermissionKey.CATALOGS_MANAGE)
@Controller('admin/cruise-lines/:cruiseLineId/cancellation-policies')
export class AdminCancellationPoliciesController {
  constructor(
    private readonly listPolicies: ListCancellationPoliciesUseCase,
    private readonly createPolicy: CreateCancellationPolicyUseCase,
    private readonly updatePolicy: UpdateCancellationPolicyUseCase,
    private readonly deletePolicy: DeleteCancellationPolicyUseCase,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: CancellationPolicyListResponseDto })
  async list(
    @Param('cruiseLineId') cruiseLineId: string,
  ): Promise<CancellationPolicyListResponseDto> {
    const policies = await this.listPolicies.execute(cruiseLineId);
    return { data: policies.map(toCancellationPolicyDto) };
  }

  /** 422 con cada hueco o solape de los tramos, o si se solapa con otra política. */
  @Post()
  @ApiOkResponse({ type: CancellationPolicyDto })
  async create(
    @Param('cruiseLineId') cruiseLineId: string,
    @Body() dto: SaveCancellationPolicyDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<CancellationPolicyDto> {
    return toCancellationPolicyDto(
      await this.createPolicy.execute(cruiseLineId, dto, actorFrom(user, request)),
    );
  }

  @Put(':policyId')
  @ApiOkResponse({ type: CancellationPolicyDto })
  async update(
    @Param('cruiseLineId') cruiseLineId: string,
    @Param('policyId') policyId: string,
    @Body() dto: SaveCancellationPolicyDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<CancellationPolicyDto> {
    return toCancellationPolicyDto(
      await this.updatePolicy.execute(cruiseLineId, policyId, dto, actorFrom(user, request)),
    );
  }

  @Delete(':policyId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(
    @Param('cruiseLineId') cruiseLineId: string,
    @Param('policyId') policyId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<void> {
    return this.deletePolicy.execute(cruiseLineId, policyId, actorFrom(user, request));
  }
}
