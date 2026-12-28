import { Controller, Header, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CronEndpoint } from '../../../shared/decorators/cron-endpoint.decorator.js';
import { SyncExchangeRateUseCase } from '../application/sync-exchange-rate.use-case.js';
import { SyncExchangeRateResponseDto } from './exchange-rate-response.dto.js';

/** Tareas programadas del tipo de cambio (Cron Job de cPanel cada 30 minutos). */
@ApiTags('internal-cron')
@CronEndpoint()
@Controller('internal/cron')
export class CronExchangeRateController {
  constructor(private readonly syncExchangeRate: SyncExchangeRateUseCase) {}

  /** HU-CRU-40 */
  @Post('sync-exchange-rate')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: SyncExchangeRateResponseDto })
  sync(): Promise<SyncExchangeRateResponseDto> {
    return this.syncExchangeRate.execute();
  }
}
