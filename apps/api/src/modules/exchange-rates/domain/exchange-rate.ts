/** Un intento de sincronización del dólar guardado en `exchange_rates` (HU-CRU-40). */
export interface ExchangeRateRecord {
  id: string;
  /** Pesos por dólar con 4 decimales (`'950.1234'`); null si el intento falló. */
  rate: string | null;
  source: string;
  observedAt: Date | null;
  fetchedAt: Date;
  isValid: boolean;
  errorMessage: string | null;
}

export type NewExchangeRate = Omit<ExchangeRateRecord, 'id'> & { rawPayload: unknown };

export interface ExchangeRatePage {
  items: ExchangeRateRecord[];
  totalItems: number;
}

export interface ExchangeRateRepository {
  save(attempt: NewExchangeRate): Promise<ExchangeRateRecord>;
  /** Último intento válido (USD → CLP), por fecha de consulta. */
  findLatestValid(): Promise<ExchangeRateRecord | null>;
  /** Último intento, válido o no. */
  findLatestAttempt(): Promise<ExchangeRateRecord | null>;
  /** Intentos desde `since`, del más reciente al más antiguo. */
  listSince(since: Date, page: { skip: number; take: number }): Promise<ExchangeRatePage>;
}

export const EXCHANGE_RATE_REPOSITORY = Symbol('EXCHANGE_RATE_REPOSITORY');
