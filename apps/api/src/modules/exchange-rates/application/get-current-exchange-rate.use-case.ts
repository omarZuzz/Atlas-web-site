import { Injectable } from '@nestjs/common';
import type { ExchangeRateCurrentResponse } from '@atlas/shared';
import { ExchangeRatesService } from './exchange-rates.service.js';

/** HU-CRU-14: tipo de cambio vigente para mostrar los precios en CLP (`null` → solo USD). */
@Injectable()
export class GetCurrentExchangeRateUseCase {
  constructor(private readonly exchangeRates: ExchangeRatesService) {}

  async execute(now: Date = new Date()): Promise<ExchangeRateCurrentResponse> {
    return { current: await this.exchangeRates.current(now) };
  }
}
