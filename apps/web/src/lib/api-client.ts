import { apiErrorSchema, type ApiError } from '@atlas/shared';
import type { z } from 'zod';

/** Error uniforme para cualquier fallo al hablar con la API. */
export class ApiClientError extends Error {
  constructor(
    readonly status: number,
    readonly body: ApiError | null,
    message: string,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }

  /** Mensaje apto para mostrar al usuario (nunca detalles internos). */
  get userMessage(): string {
    const message = this.body?.message;
    if (Array.isArray(message)) return message.join('. ');
    return message ?? 'No pudimos completar la solicitud. Intenta nuevamente.';
  }
}

type NextFetchOptions = { revalidate?: number | false; tags?: string[] };

export interface ApiRequestOptions<TSchema extends z.ZodType> extends Omit<RequestInit, 'body'> {
  /** Esquema Zod de la respuesta (de @atlas/shared): la respuesta se valida en tiempo de ejecución. */
  schema: TSchema;
  /** Cuerpo JSON; se serializa automáticamente. */
  json?: unknown;
  /** Cuerpo multipart (subida de archivos). El navegador pone el Content-Type con su boundary. */
  formData?: FormData;
  /** Query string. Los valores undefined se omiten. */
  query?: Record<string, string | number | boolean | undefined>;
  /** Opciones de caché de Next.js (ISR por tags o tiempo). */
  next?: NextFetchOptions;
}

const getBaseUrl = (): string => {
  const url = process.env.NEXT_PUBLIC_API_URL;
  if (!url) {
    throw new Error('Falta NEXT_PUBLIC_API_URL');
  }
  return url.replace(/\/+$/, '');
};

export const buildUrl = (path: string, query?: ApiRequestOptions<z.ZodType>['query']): string => {
  const url = new URL(`${getBaseUrl()}/${path.replace(/^\/+/, '')}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  return url.toString();
};

/**
 * Cliente HTTP tipado hacia la API NestJS. Es la ÚNICA vía de comunicación web → backend.
 * Envía cookies (`credentials: 'include'`) para la sesión del panel.
 */
export async function apiRequest<TSchema extends z.ZodType>(
  path: string,
  { schema, json, formData, query, headers, ...init }: ApiRequestOptions<TSchema>,
): Promise<z.infer<TSchema>> {
  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      ...init,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: formData ?? (json !== undefined ? JSON.stringify(json) : undefined),
    } as RequestInit);
  } catch {
    throw new ApiClientError(0, null, 'No se pudo conectar con la API');
  }

  const payload: unknown = response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(payload);
    throw new ApiClientError(
      response.status,
      parsed.success ? parsed.data : null,
      `La API respondió ${response.status} en ${path}`,
    );
  }

  const result = schema.safeParse(payload);
  if (!result.success) {
    throw new ApiClientError(response.status, null, `Respuesta inesperada de la API en ${path}`);
  }
  return result.data;
}

export const apiClient = {
  get: <T extends z.ZodType>(path: string, options: Omit<ApiRequestOptions<T>, 'json'>) =>
    apiRequest(path, { ...options, method: 'GET' }),
  post: <T extends z.ZodType>(path: string, options: ApiRequestOptions<T>) =>
    apiRequest(path, { ...options, method: 'POST' }),
  put: <T extends z.ZodType>(path: string, options: ApiRequestOptions<T>) =>
    apiRequest(path, { ...options, method: 'PUT' }),
  patch: <T extends z.ZodType>(path: string, options: ApiRequestOptions<T>) =>
    apiRequest(path, { ...options, method: 'PATCH' }),
  delete: <T extends z.ZodType>(path: string, options: ApiRequestOptions<T>) =>
    apiRequest(path, { ...options, method: 'DELETE' }),
};
