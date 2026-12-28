import { Body, Controller, Get, Header, Put, Query, Req } from '@nestjs/common';
import type { Request } from 'express';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { buildPaginationMeta, PermissionKey } from '@atlas/shared';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator.js';
import { RequirePermission } from '../../../shared/decorators/require-permission.decorator.js';
import { PaginationQueryDto, toSkipTake } from '../../../shared/pagination/pagination-query.dto.js';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import { GetExchangeSettingsUseCase } from '../application/get-exchange-settings.use-case.js';
import { ListExchangeRateHistoryUseCase } from '../application/list-exchange-rate-history.use-case.js';
import { UpdateExchangeSettingsUseCase } from '../application/update-exchange-settings.use-case.js';
import {
  ExchangeRateHistoryResponseDto,
  ExchangeSettingsDto,
} from './exchange-rate-response.dto.js';
import { UpdateExchangeSettingsDto } from './update-exchange-settings.dto.js';
import { toHistoryItem } from './exchange-rate.mapper.js';

/** Tipo de cambio en el panel. Exige `settings.exchange`. */
@ApiTags('admin-exchange-rates')
@RequirePermission(PermissionKey.SETTINGS_EXCHANGE)
@Controller('admin')
export class AdminExchangeRatesController {
  constructor(
    private readonly listHistory: ListExchangeRateHistoryUseCase,
    private readonly getSettings: GetExchangeSettingsUseCase,
    private readonly updateSettings: UpdateExchangeSettingsUseCase,
  ) {}

  /** HU-CRU-40 · criterio 5: valores y errores de los últimos 90 días. */
  @Get('exchange-rates/history')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: ExchangeRateHistoryResponseDto })
  async history(@Query() query: PaginationQueryDto): Promise<ExchangeRateHistoryResponseDto> {
    const { items, totalItems } = await this.listHistory.execute(toSkipTake(query));
    return {
      data: items.map(toHistoryItem),
      meta: buildPaginationMeta(query.page, query.pageSize, totalItems),
    };
  }

  /** HU-CRU-41: margen, redondeo y valor manual, con el tipo de cambio vigente. */
  @Get('settings/exchange')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: ExchangeSettingsDto })
  settings(): Promise<ExchangeSettingsDto> {
    return this.getSettings.execute();
  }

  /** HU-CRU-41: guarda la configuración; queda en la auditoría y en `updated_by_id`. */
  @Put('settings/exchange')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: ExchangeSettingsDto })
  update(
    @Body() dto: UpdateExchangeSettingsDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<ExchangeSettingsDto> {
    return this.updateSettings.execute({
      spreadPct: dto.spreadPct,
      rounding: dto.rounding,
      manualRate: dto.manualRate,
      actorId: user.id,
      ip: request.ip ?? null,
      userAgent: request.get('user-agent') ?? null,
    });
  }
}
