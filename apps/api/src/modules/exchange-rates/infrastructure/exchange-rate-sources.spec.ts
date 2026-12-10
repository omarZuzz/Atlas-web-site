import { ExchangeRateSourceError } from '../domain/exchange-rate-source.js';
import { BancoCentralSource } from './banco-central.source.js';
import { MindicadorSource } from './mindicador.source.js';

const NOW = new Date('2026-12-09T15:00:00Z');

const mockFetch = (body: unknown, status = 200) =>
  jest
    .spyOn(global, 'fetch')
    .mockResolvedValue(
      new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
    );

afterEach(() => jest.restoreAllMocks());

describe('MindicadorSource', () => {
  const source = new MindicadorSource('https://mindicador.cl/api/dolar');

  it('toma el valor más reciente de la serie', async () => {
    mockFetch({
      codigo: 'dolar',
      serie: [
        { fecha: '2026-12-09T03:00:00.000Z', valor: 950.12 },
        { fecha: '2026-12-08T03:00:00.000Z', valor: 948.3 },
      ],
    });
    await expect(source.fetchLatest()).resolves.toEqual({
      value: 950.12,
      observedAt: new Date('2026-12-09T03:00:00.000Z'),
      raw: { serie: [{ fecha: '2026-12-09T03:00:00.000Z', valor: 950.12 }] },
    });
  });

  it('falla con un error de fuente si el formato cambió o hay error HTTP', async () => {
    mockFetch({ codigo: 'dolar' });
    await expect(source.fetchLatest()).rejects.toThrow(ExchangeRateSourceError);
    mockFetch('Servicio no disponible', 503);
    await expect(source.fetchLatest()).rejects.toThrow('respondió HTTP 503');
    mockFetch('<html>', 200);
    await expect(source.fetchLatest()).rejects.toThrow('no es JSON');
  });

  it('informa si no hay conexión', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new TypeError('fetch failed'));
    await expect(source.fetchLatest()).rejects.toThrow('no se pudo conectar');
  });
});

describe('BancoCentralSource', () => {
  const source = new BancoCentralSource(
    'https://si3.bcentral.cl/SieteRestWS/SieteRestWS.ashx',
    'usuario',
    'clave',
  );

  it('pide la serie del dólar observado y toma la última observación con dato', async () => {
    const spy = mockFetch({
      Codigo: 0,
      Descripcion: 'Success',
      Series: {
        seriesId: 'F073.TCO.PRE.Z.D',
        Obs: [
          { indexDateString: '05-12-2026', value: '948.30', statusCode: 'OK' },
          { indexDateString: '08-12-2026', value: '950.12', statusCode: 'OK' },
          { indexDateString: '09-12-2026', value: 'NaN', statusCode: 'ND' },
        ],
      },
    });

    await expect(source.fetchLatest(NOW)).resolves.toEqual({
      value: '950.12',
      observedAt: new Date('2026-12-08T00:00:00Z'),
      raw: { Obs: [{ indexDateString: '08-12-2026', value: '950.12', statusCode: 'OK' }] },
    });
    const url = new URL(String(spy.mock.calls[0]?.[0]));
    expect(url.searchParams.get('timeseries')).toBe('F073.TCO.PRE.Z.D');
    expect(url.searchParams.get('firstdate')).toBe('2026-11-29');
    expect(url.searchParams.get('lastdate')).toBe('2026-12-09');
  });

  it('informa el error del Banco Central sin exponer las credenciales', async () => {
    mockFetch({ Codigo: -5, Descripcion: 'Invalid username or password' });
    const error = await source.fetchLatest(NOW).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ExchangeRateSourceError);
    expect((error as Error).message).toBe(
      'el Banco Central respondió: Invalid username or password',
    );
    expect((error as Error).message).not.toContain('clave');
  });
});
