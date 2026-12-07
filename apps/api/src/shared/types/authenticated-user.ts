import type { RoleName } from '@atlas/shared';

/** Payload del access token (JWT). Lo emite el módulo auth. */
export interface AccessTokenPayload {
  sub: string;
  email: string;
  roles: RoleName[];
}

/** Usuario autenticado que los guards adjuntan a `request.user`. */
export interface AuthenticatedUser {
  id: string;
  email: string;
  roles: RoleName[];
}
