import { ApiRoutes, healthResponseSchema } from '@atlas/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiClient, buildUrl } from './api-client';

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('api-client', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://localhost:3001/api/v1/');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('arma la URL con el prefijo y omite parámetros vacíos', () => {
    expect(buildUrl('/health', { page: 2, q: undefined })).toBe(
      'http://localhost:3001/api/v1/health?page=2',
    );
  });

  it('valida la respuesta con el esquema compartido y envía cookies', async () => {
    const body = {
      status: 'ok',
      db: 'ok',
      version: '0.1.0',
      timestamp: '2026-12-07T00:00:00.000Z',
    };
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(200, body));

    await expect(
      apiClient.get(ApiRoutes.health, { schema: healthResponseSchema }),
    ).resolves.toEqual(body);
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ credentials: 'include', method: 'GET' });
  });

  it('convierte los errores de la API en ApiClientError con mensaje para el usuario', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(400, {
        statusCode: 400,
        error: 'Bad Request',
        message: ['email debe ser un correo válido'],
        path: '/api/v1/x',
        timestamp: '2026-12-07T00:00:00.000Z',
      }),
    );

    const error = await apiClient
      .post('/x', { schema: healthResponseSchema, json: {} })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiClientError);
    expect((error as ApiClientError).status).toBe(400);
    expect((error as ApiClientError).userMessage).toBe('email debe ser un correo válido');
  });

  it('rechaza respuestas que no cumplen el contrato', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(200, { status: 'raro' }));
    await expect(apiClient.get('/health', { schema: healthResponseSchema })).rejects.toThrow(
      /inesperada/,
    );
  });

  it('informa error de red sin exponer detalles', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('fetch failed'));
    await expect(apiClient.get('/health', { schema: healthResponseSchema })).rejects.toMatchObject({
      status: 0,
    });
  });
});
