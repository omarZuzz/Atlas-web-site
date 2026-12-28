/** Lo que entrega una fuente del dólar, sin validar todavía. */
export interface SourceQuote {
  /** Valor tal como vino (número o texto); lo valida `parseExchangeRate`. */
  value: unknown;
  /** Fecha del indicador según la fuente. */
  observedAt: Date | null;
  /** Respuesta original, para guardarla si el valor resulta inválido. */
  raw: unknown;
}

/** Error de la fuente (red, HTTP, formato). Lleva la respuesta para guardarla en el intento. */
export class ExchangeRateSourceError extends Error {
  constructor(
    message: string,
    readonly raw: unknown = null,
  ) {
    super(message);
    this.name = 'ExchangeRateSourceError';
  }
}

/** Puerto de una fuente del dólar observado (HU-CRU-40). Las implementaciones viven en infrastructure. */
export interface ExchangeRateSource {
  /** Nombre guardado en `exchange_rates.source` (p. ej. `mindicador.cl`). */
  readonly name: string;
  fetchLatest(now: Date): Promise<SourceQuote>;
}

export const EXCHANGE_RATE_SOURCE = Symbol('EXCHANGE_RATE_SOURCE');
