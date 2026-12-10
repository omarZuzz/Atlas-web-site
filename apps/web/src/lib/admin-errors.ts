import { catalogCopy } from '@/data/catalog-copy';
import { packageCopy } from '@/data/package-copy';
import { ApiClientError } from './api-client';

/** Mensaje para el usuario de un error de la API en una acción del panel. */
export const adminActionError = (error: unknown): string => {
  if (!(error instanceof ApiClientError)) return catalogCopy.errors.generic;
  if (error.status === 0) return catalogCopy.errors.network;
  if (error.status === 403) return catalogCopy.errors.forbidden;
  if (error.status === 404) return catalogCopy.errors.notFound;
  if ([400, 409, 422].includes(error.status)) return error.userMessage;
  return catalogCopy.errors.generic;
};

/** Mensaje para una página del panel que no pudo cargar sus datos. */
export const adminLoadError = (error: unknown): string => {
  if (error instanceof ApiClientError && error.status === 403) return catalogCopy.errors.forbidden;
  if (error instanceof ApiClientError && error.status === 404) return catalogCopy.errors.notFound;
  return catalogCopy.errors.load;
};

/** Como `adminLoadError`, pero con el mensaje de permiso de los paquetes. */
export const packageLoadError = (error: unknown): string =>
  error instanceof ApiClientError && error.status === 403
    ? packageCopy.forbidden
    : adminLoadError(error);
