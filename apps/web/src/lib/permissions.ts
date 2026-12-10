import { hasAnyPermission, type AdminMeResponse, type PermissionKey } from '@atlas/shared';

type SessionWithPermissions = Pick<AdminMeResponse, 'permissions'> | null | undefined;

/**
 * HU-CRU-51 · criterio 2: indica si la sesión tiene al menos uno de los permisos.
 * Solo sirve para OCULTAR botones y menús: el permiso lo valida siempre la API.
 */
export const can = (
  session: SessionWithPermissions,
  ...permissions: [PermissionKey, ...PermissionKey[]]
): boolean => hasAnyPermission(session?.permissions ?? [], permissions);
