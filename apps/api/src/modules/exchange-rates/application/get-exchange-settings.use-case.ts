import { Injectable } from '@nestjs/common';
import type { ExchangeSettings } from '@atlas/shared';
import { ExchangeRatesService } from './exchange-rates.service.js';
import { FxSettingsReader } from './fx-settings.reader.js';

/** HU-CRU-41: configuración del cálculo en CLP y el tipo de cambio vigente con ella. */
@Injectable()
export class GetExchangeSettingsUseCase {
  constructor(
    private readonly fxSettings: FxSettingsReader,
    private readonly exchangeRates: ExchangeRatesService,
  ) {}

  async execute(now: Date = new Date()): Promise<ExchangeSettings> {
    const settings = await this.fxSettings.read();
    return {
      spreadPct: settings.spreadPct,
      rounding: settings.rounding,
      manualRate: settings.manualRate,
      current: await this.exchangeRates.current(now),
    };
  }
}
