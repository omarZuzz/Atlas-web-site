import type { ExchangeRateHistoryItem } from '@atlas/shared';
import type { ExchangeRateRecord } from '../domain/exchange-rate.js';

/** Nunca expone la respuesta cruda de la fuente (`raw_payload`). */
export const toHistoryItem = (record: ExchangeRateRecord): ExchangeRateHistoryItem => ({
  id: record.id,
  rate: record.rate,
  source: record.source,
  observedAt: record.observedAt?.toISOString() ?? null,
  fetchedAt: record.fetchedAt.toISOString(),
  isValid: record.isValid,
  errorMessage: record.errorMessage,
});
