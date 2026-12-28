import {
  ExchangeRateSourceError,
  type ExchangeRateSource,
  type SourceQuote,
} from '../domain/exchange-rate-source.js';
import { getJson, isObject } from './http-json.js';

/** Serie del dólar observado en la Base de Datos Estadísticos del Banco Central de Chile. */
export const BCCH_DOLAR_OBSERVADO = 'F073.TCO.PRE.Z.D';

/** Días hacia atrás que se piden: cubre fines de semana y feriados largos. */
const LOOKBACK_DAYS = 10;

const isoDate = (date: Date): string => date.toISOString().slice(0, 10);

/** `09-12-2026` → fecha UTC. */
const parseBcchDate = (value: unknown): Date | null => {
  if (typeof value !== 'string') return null;
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value);
  if (!match) return null;
  const date = new Date(`${match[3]}-${match[2]}-${match[1]}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date;
};

/**
 * API oficial del Banco Central de Chile (SieteRestWS), fuente preferida (D-27). Requiere
 * usuario y contraseña gratuitos (`BCCH_API_USER`, `BCCH_API_PASSWORD`). Respuesta:
 * `{ Codigo: 0, Series: { Obs: [{ indexDateString: '09-12-2026', value: '950.12', statusCode: 'OK' }] } }`.
 * Los días sin dato vienen con `statusCode` distinto de `OK`; se toma la última observación válida.
 */
export class BancoCentralSource implements ExchangeRateSource {
  readonly name = 'bcentral.cl';

  constructor(
    private readonly url: string,
    private readonly user: string,
    private readonly password: string,
  ) {}

  async fetchLatest(now: Date): Promise<SourceQuote> {
    const url = new URL(this.url);
    url.search = new URLSearchParams({
      user: this.user,
      pass: this.password,
      firstdate: isoDate(new Date(now.getTime() - LOOKBACK_DAYS * 86_400_000)),
      lastdate: isoDate(now),
      timeseries: BCCH_DOLAR_OBSERVADO,
      function: 'GetSeries',
    }).toString();

    const raw = await getJson(url);
    if (!isObject(raw) || raw.Codigo !== 0) {
      const detail =
        isObject(raw) && typeof raw.Descripcion === 'string'
          ? raw.Descripcion
          : 'respuesta inesperada';
      throw new ExchangeRateSourceError(`el Banco Central respondió: ${detail}`, raw);
    }
    const series = isObject(raw.Series) ? raw.Series : null;
    const observations = series && Array.isArray(series.Obs) ? (series.Obs as unknown[]) : [];
    const latest = observations
      .filter(isObject)
      .filter((obs) => obs.statusCode === 'OK')
      .at(-1);
    if (!latest) {
      throw new ExchangeRateSourceError(`sin datos en los últimos ${LOOKBACK_DAYS} días`, raw);
    }
    return {
      value: latest.value,
      observedAt: parseBcchDate(latest.indexDateString),
      raw: { Obs: [latest] },
    };
  }
}
