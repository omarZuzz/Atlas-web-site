import type { RoleName } from '@atlas/shared';

/** Usuario autenticado que el guard de sesión adjunta a `request.user`. */
export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  roles: RoleName[];
  /** HU-PWD-02: debe cambiar la contraseña inicial antes de usar el panel. */
  mustChangePassword: boolean;
  /** Hash de la sesión actual (identificador en base de datos, nunca el token de la cookie). */
  sessionId: string;
  /** Momento en que la sesión vence si no hay actividad. */
  sessionExpiresAt: Date;
}
