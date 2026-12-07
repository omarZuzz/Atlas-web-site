import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { RoleName, UserStatus } from '@atlas/shared';
import { AuditService } from '../../audit/application/audit.service.js';
import { PASSWORD_HASHER, type PasswordHasher } from '../../../shared/security/password-hasher.js';
import type { UserAccount } from '../../users/domain/user-account.js';
import { UserAccountsService } from '../../users/application/user-accounts.service.js';
import { AUTH_POLICY, type AuthPolicy } from '../domain/auth-policy.js';
import {
  computeLockedUntil,
  LOGIN_ATTEMPT_REPOSITORY,
  type LoginAttemptRepository,
} from '../domain/login-attempt.js';
import { SESSION_REPOSITORY, type Session, type SessionRepository } from '../domain/session.js';
import { generateSessionToken, hashSessionToken } from '../domain/session-token.js';
import { AUTH_MESSAGES } from './auth-messages.js';

export interface LoginCommand {
  email: string;
  password: string;
  remember: boolean;
  ip: string | null;
  userAgent: string | null;
}

export interface LoginResult {
  /** Token en claro para la cookie. No se guarda en ningún lado. */
  token: string;
  session: Session;
  user: UserAccount;
}

/**
 * HU-AUT-01 · Iniciar sesión con email y contraseña.
 * Incluye el bloqueo por intentos fallidos (HU-AUT-04) y «Recordarme» (HU-AUT-05).
 */
@Injectable()
export class LoginUseCase {
  /** Hash de relleno para que un email inexistente tarde lo mismo que uno real. */
  private dummyHash: Promise<string> | undefined;

  constructor(
    private readonly users: UserAccountsService,
    private readonly audit: AuditService,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
    @Inject(LOGIN_ATTEMPT_REPOSITORY) private readonly attempts: LoginAttemptRepository,
    @Inject(AUTH_POLICY) private readonly policy: AuthPolicy,
  ) {}

  async execute(command: LoginCommand, now: Date = new Date()): Promise<LoginResult> {
    // Criterio 4: el email no distingue mayúsculas y se recortan espacios.
    const email = command.email.trim().toLowerCase();
    const context = { ip: command.ip, userAgent: command.userAgent };

    if (await this.lockedUntil(email, now)) {
      await this.attempts.record({ email, ...context, success: false, reason: 'locked' });
      throw new HttpException(AUTH_MESSAGES.locked, HttpStatus.TOO_MANY_REQUESTS);
    }

    const user = await this.users.findByEmail(email);
    const passwordOk = await this.hasher.verify(
      user?.passwordHash ?? (await this.getDummyHash()),
      command.password,
    );

    // Criterios 2 y 3: credenciales inválidas o usuario no activo → mismo mensaje genérico.
    if (!user || !passwordOk || user.status !== UserStatus.ACTIVE) {
      await this.registerFailure(email, user, context, now);
      throw new UnauthorizedException(AUTH_MESSAGES.invalidCredentials);
    }

    // TODO(HU-2FA-02): si user.twoFactorEnabled, responder «requiere 2FA» antes de crear la sesión.

    await this.attempts.record({ email, ...context, success: true, reason: null });
    await this.users.recordLogin(user.id, now);

    const isAdmin = user.roles.includes(RoleName.ADMIN);
    // HU-AUT-05 · criterio 3: «Recordarme» no está disponible para el rol Admin.
    const remember = command.remember && !isAdmin;
    const token = generateSessionToken();
    const session: Session = {
      id: hashSessionToken(token),
      userId: user.id,
      ip: command.ip,
      userAgent: command.userAgent,
      remember,
      idleTimeout: remember
        ? this.policy.rememberTtl
        : isAdmin
          ? this.policy.idleTtlAdmin
          : this.policy.idleTtl,
      lastSeenAt: now,
      expiresAt: new Date(
        now.getTime() + (remember ? this.policy.rememberTtl : this.policy.absoluteTtl) * 1000,
      ),
      revokedAt: null,
    };
    await this.sessions.create(session);

    await this.audit.record({
      userId: user.id,
      action: 'auth.login',
      entity: 'user',
      entityId: user.id,
      after: { remember },
      ...context,
    });

    return { token, session, user };
  }

  private async lockedUntil(email: string, now: Date): Promise<Date | null> {
    const since = new Date(now.getTime() - this.policy.lockWindow * 1000);
    const failures = await this.attempts.findRecentFailures(email, since);
    return computeLockedUntil(
      failures,
      this.policy.maxFailedAttempts,
      this.policy.lockDuration,
      now,
    );
  }

  private async registerFailure(
    email: string,
    user: UserAccount | null,
    context: { ip: string | null; userAgent: string | null },
    now: Date,
  ): Promise<void> {
    await this.attempts.record({
      email,
      ...context,
      success: false,
      reason: 'invalid_credentials',
    });
    // Criterio 5 de HU-AUT-04: cada intento fallido y cada bloqueo queda registrado.
    const base = {
      userId: user?.id ?? null,
      entity: 'user',
      entityId: user?.id ?? null,
      ...context,
    };
    await this.audit.record({ ...base, action: 'auth.login_failed', after: { email } });
    if (await this.lockedUntil(email, now)) {
      await this.audit.record({ ...base, action: 'auth.locked', after: { email } });
    }
  }

  private getDummyHash(): Promise<string> {
    this.dummyHash ??= this.hasher.hash(generateSessionToken());
    return this.dummyHash;
  }
}
