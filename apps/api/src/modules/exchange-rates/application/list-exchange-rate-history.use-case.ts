import { Inject, Injectable } from '@nestjs/common';
import {
  EXCHANGE_RATE_REPOSITORY,
  type ExchangeRatePage,
  type ExchangeRateRepository,
} from '../domain/exchange-rate.js';

/** HU-CRU-40 · criterio 5: historial de valores y errores de los últimos 90 días. */
export const HISTORY_DAYS = 90;

@Injectable()
export class ListExchangeRateHistoryUseCase {
  constructor(
    @Inject(EXCHANGE_RATE_REPOSITORY) private readonly repository: ExchangeRateRepository,
  ) {}

  execute(page: { skip: number; take: number }, now: Date = new Date()): Promise<ExchangeRatePage> {
    const since = new Date(now.getTime() - HISTORY_DAYS * 86_400_000);
    return this.repository.listSince(since, page);
  }
}
