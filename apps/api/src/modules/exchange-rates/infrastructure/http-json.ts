import { ExchangeRateSourceError } from '../domain/exchange-rate-source.js';

const TIMEOUT_MS = 10_000;

/** GET con límite de tiempo. Los errores salen como ExchangeRateSourceError, sin la URL (puede llevar credenciales). */
export const getJson = async (url: URL): Promise<unknown> => {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'TimeoutError';
    throw new ExchangeRateSourceError(
      timedOut ? `sin respuesta en ${TIMEOUT_MS / 1000} s` : 'no se pudo conectar',
    );
  }
  const text = await response.text();
  if (!response.ok) {
    throw new ExchangeRateSourceError(`respondió HTTP ${response.status}`, text.slice(0, 2000));
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ExchangeRateSourceError('la respuesta no es JSON', text.slice(0, 2000));
  }
};

export const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
