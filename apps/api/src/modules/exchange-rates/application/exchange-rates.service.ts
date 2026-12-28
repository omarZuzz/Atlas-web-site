import { Inject, Injectable } from '@nestjs/common';
import type { CurrentExchangeRate } from '@atlas/shared';
import { EXCHANGE_RATE_REPOSITORY, type ExchangeRateRepository } from '../domain/exchange-rate.js';
import { FxSettingsReader } from './fx-settings.reader.js';

/** HU-CRU-40 · criterio 2: el sitio nunca llama a la fuente en una visita; esto se cachea 5 minutos. */
export const CURRENT_RATE_CACHE_MS = 5 * 60_000;

export const MANUAL_SOURCE = 'manual';

/**
 * Servicio público del módulo exchange-rates: tipo de cambio vigente y cómo convertir a CLP.
 * Usa el valor manual si está activo (HU-CRU-41) o, si no, el último valor válido (HU-CRU-40).
 * Devuelve null si no hay ninguno: en ese caso se muestra solo USD (HU-CRU-14 · criterio 3).
 * La caché vive en memoria de cada proceso; `invalidate()` la limpia al cambiar algo.
 */
@Injectable()
export class ExchangeRatesService {
  private cache: { value: CurrentExchangeRate | null; expiresAt: number } | null = null;

  constructor(
    @Inject(EXCHANGE_RATE_REPOSITORY) private readonly repository: ExchangeRateRepository,
    private readonly fxSettings: FxSettingsReader,
  ) {}

  async current(now: Date = new Date()): Promise<CurrentExchangeRate | null> {
    if (this.cache && this.cache.expiresAt > now.getTime()) return this.cache.value;

    const value = await this.load();
    this.cache = { value, expiresAt: now.getTime() + CURRENT_RATE_CACHE_MS };
    return value;
  }

  invalidate(): void {
    this.cache = null;
  }

  private async load(): Promise<CurrentExchangeRate | null> {
    const settings = await this.fxSettings.read();
    const conversion = { spreadPct: settings.spreadPct, rounding: settings.rounding };

    if (settings.manualRate) {
      return {
        rate: settings.manualRate,
        ...conversion,
        referenceAt: (settings.manualRateUpdatedAt ?? new Date()).toISOString(),
        source: MANUAL_SOURCE,
        isManual: true,
      };
    }

    const latest = await this.repository.findLatestValid();
    if (!latest?.rate) return null;
    return {
      rate: latest.rate,
      ...conversion,
      referenceAt: (latest.observedAt ?? latest.fetchedAt).toISOString(),
      source: latest.source,
      isManual: false,
    };
  }
}
