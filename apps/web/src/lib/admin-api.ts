import { cookies } from 'next/headers';
import { SESSION_COOKIES } from '@atlas/shared';
import type { z } from 'zod';
import { apiClient } from './api-client';

/**
 * GET autenticado desde un Server Component del panel: reenvía la cookie de sesión a la API,
 * que es quien valida la sesión y el permiso. Nunca se cachea (datos por usuario).
 * Lanza ApiClientError (401, 403…) para que la página decida qué mostrar.
 */
export async function adminApiGet<TSchema extends z.ZodType>(
  path: string,
  schema: TSchema,
): Promise<z.infer<TSchema>> {
  const token = (await cookies()).get(SESSION_COOKIES.admin)?.value;
  return apiClient.get(path, {
    schema,
    cache: 'no-store',
    headers: token ? { Cookie: `${SESSION_COOKIES.admin}=${token}` } : {},
  });
}
