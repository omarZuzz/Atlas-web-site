import { cookies } from 'next/headers';
import { cache } from 'react';
import {
  adminMeResponseSchema,
  ApiRoutes,
  SESSION_COOKIES,
  type AdminMeResponse,
} from '@atlas/shared';
import { apiClient, ApiClientError } from './api-client';

/**
 * Sesión del panel leída en el servidor (Server Components). Reenvía la cookie a la API,
 * que es quien la valida (HU-AUT-02). Devuelve null si no hay sesión o ya no es válida.
 * `cache` evita repetir la llamada en un mismo render (layout + página).
 */
export const getAdminSession = cache(async (): Promise<AdminMeResponse | null> => {
  const token = (await cookies()).get(SESSION_COOKIES.admin)?.value;
  if (!token) return null;
  try {
    return await apiClient.get(ApiRoutes.adminAuthMe, {
      schema: adminMeResponseSchema,
      cache: 'no-store',
      headers: { Cookie: `${SESSION_COOKIES.admin}=${token}` },
    });
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 401) return null;
    throw error;
  }
});
