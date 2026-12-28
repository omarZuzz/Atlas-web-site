import {
  ExchangeRateSourceError,
  type ExchangeRateSource,
  type SourceQuote,
} from '../domain/exchange-rate-source.js';
import { getJson, isObject } from './http-json.js';

/**
 * Dólar observado publicado por mindicador.cl (toma los datos del Banco Central de Chile).
 * Respuesta: `{ serie: [{ fecha: '2026-12-09T03:00:00.000Z', valor: 950.12 }, ...] }`, la más
 * reciente primero. Se usa cuando no hay credenciales del Banco Central (D-27).
 */
export class MindicadorSource implements ExchangeRateSource {
  readonly name = 'mindicador.cl';

  constructor(private readonly url: string) {}

  async fetchLatest(): Promise<SourceQuote> {
    const raw = await getJson(new URL(this.url));
    const latest = isObject(raw) && Array.isArray(raw.serie) ? (raw.serie[0] as unknown) : null;
    if (!isObject(latest)) {
      throw new ExchangeRateSourceError('la respuesta no trae la serie del dólar', raw);
    }
    const observedAt = typeof latest.fecha === 'string' ? new Date(latest.fecha) : null;
    return {
      value: latest.valor,
      observedAt: observedAt && !Number.isNaN(observedAt.getTime()) ? observedAt : null,
      raw: { serie: [latest] },
    };
  }
}
