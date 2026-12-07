import type { RoleName } from '@atlas/shared';

/** Usuario autenticado que el guard de sesión adjunta a `request.user`. */
export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  roles: RoleName[];
  /** Hash de la sesión actual (identificador en base de datos, nunca el token de la cookie). */
  sessionId: string;
  /** Momento en que la sesión vence si no hay actividad. */
  sessionExpiresAt: Date;
}
