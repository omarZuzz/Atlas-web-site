import type { AdminLoginResponse, AdminMeResponse, SessionUser } from '@atlas/shared';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import type { UserAccount } from '../../users/domain/user-account.js';

/** Nunca expone el hash de la contraseña ni datos de 2FA. */
const toSessionUser = ({
  id,
  email,
  name,
  roles,
}: UserAccount | AuthenticatedUser): SessionUser => ({
  id,
  email,
  name,
  roles,
});

export const toLoginResponse = (user: UserAccount): AdminLoginResponse => ({
  status: 'authenticated',
  user: toSessionUser(user),
  mustChangePassword: user.mustChangePassword,
});

export const toMeResponse = (user: AuthenticatedUser): AdminMeResponse => ({
  user: toSessionUser(user),
  mustChangePassword: user.mustChangePassword,
  session: { expiresAt: user.sessionExpiresAt.toISOString() },
});
