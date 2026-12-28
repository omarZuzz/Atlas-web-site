import type { AdminLoginResponse, AdminMeResponse, SessionUser } from '@atlas/shared';
import type { AuthenticatedUser } from '../../../shared/types/authenticated-user.js';
import type { SessionProfile } from '../application/get-session-profile.use-case.js';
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

export const toMeResponse = ({ user, permissions }: SessionProfile): AdminMeResponse => ({
  user: toSessionUser(user),
  permissions,
  mustChangePassword: user.mustChangePassword,
  session: { expiresAt: user.sessionExpiresAt.toISOString() },
});
