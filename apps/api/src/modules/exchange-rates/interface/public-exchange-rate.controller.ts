import { Controller, Get, Header } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../shared/decorators/public.decorator.js';
import { GetCurrentExchangeRateUseCase } from '../application/get-current-exchange-rate.use-case.js';
import { ExchangeRateCurrentResponseDto } from './exchange-rate-response.dto.js';

/** Tipo de cambio para el sitio público (HU-CRU-14). Sin sesión. */
@ApiTags('exchange-rate')
@Public()
@Controller('exchange-rate')
export class PublicExchangeRateController {
  constructor(private readonly getCurrent: GetCurrentExchangeRateUseCase) {}

  /** Valor vigente con margen y redondeo; `current: null` si no hay uno válido. */
  @Get('current')
  @Header('Cache-Control', 'public, max-age=60')
  @ApiOkResponse({ type: ExchangeRateCurrentResponseDto })
  current(): Promise<ExchangeRateCurrentResponseDto> {
    return this.getCurrent.execute();
  }
}
