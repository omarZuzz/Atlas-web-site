import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { UserStatus } from '@atlas/shared';
import { AuditService } from '../../audit/application/audit.service.js';
import { PASSWORD_HASHER, type PasswordHasher } from '../../../shared/security/password-hasher.js';
import { UserAccountsService } from '../../users/application/user-accounts.service.js';
import { AUTH_POLICY, type AuthPolicy } from '../domain/auth-policy.js';
import {
  computeLockedUntil,
  LOGIN_ATTEMPT_REPOSITORY,
  type LoginAttemptRepository,
} from '../domain/login-attempt.js';
import { internalPasswordViolations } from '../domain/password-policy.js';
import { SESSION_REPOSITORY, type SessionRepository } from '../domain/session.js';
import { AUTH_MESSAGES, PASSWORD_VIOLATION_MESSAGES } from './auth-messages.js';

export interface ChangePasswordCommand {
  userId: string;
  /** Sesión desde la que se pide el cambio: es la única que sigue abierta. */
  sessionId: string;
  /** Obligatoria salvo en el cambio forzado del primer ingreso (HU-PWD-02). */
  currentPassword?: string;
  newPassword: string;
  ip: string | null;
  userAgent: string | null;
}

/**
 * Cambio de contraseña del usuario de la sesión.
 * - HU-PWD-02: si la cuenta tiene «debe cambiar contraseña», la sesión ya validó la contraseña
 *   inicial en el login, así que no se vuelve a pedir. La nueva debe ser distinta de la inicial.
 * - HU-PWD-03 (base): en un cambio voluntario se exige la actual; si es incorrecta cuenta como
 *   intento fallido para el bloqueo (HU-AUT-04).
 * - HU-PWD-04: la nueva contraseña cumple la política. HU-SEG-02: se cierran las demás sesiones.
 */
@Injectable()
export class ChangePasswordUseCase {
  constructor(
    private readonly users: UserAccountsService,
    private readonly audit: AuditService,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
    @Inject(LOGIN_ATTEMPT_REPOSITORY) private readonly attempts: LoginAttemptRepository,
    @Inject(AUTH_POLICY) private readonly policy: AuthPolicy,
  ) {}

  async execute(command: ChangePasswordCommand, now: Date = new Date()): Promise<void> {
    const context = { ip: command.ip, userAgent: command.userAgent };
    const user = await this.users.findById(command.userId);
    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException(AUTH_MESSAGES.sessionExpired);
    }

    const forced = user.mustChangePassword;
    if (!forced) {
      await this.verifyCurrentPassword(user.email, user.passwordHash, command, now);
    }

    const violations = internalPasswordViolations(command.newPassword, user.email);
    if (violations.length > 0) {
      throw new BadRequestException(violations.map((rule) => PASSWORD_VIOLATION_MESSAGES[rule]));
    }
    // Criterio 3: distinta de la contraseña inicial (o de la actual en un cambio voluntario).
    if (await this.hasher.verify(user.passwordHash, command.newPassword)) {
      throw new BadRequestException(AUTH_MESSAGES.samePassword);
    }

    await this.users.changePassword(user.id, await this.hasher.hash(command.newPassword));
    await this.sessions.revokeOthers(user.id, command.sessionId, now);
    // TODO(HU-PWD-03): enviar el email de aviso del cambio cuando exista el proveedor de correo.

    await this.audit.record({
      userId: user.id,
      action: 'auth.password_changed',
      entity: 'user',
      entityId: user.id,
      after: { forced },
      ...context,
    });
  }

  private async verifyCurrentPassword(
    email: string,
    passwordHash: string,
    command: ChangePasswordCommand,
    now: Date,
  ): Promise<void> {
    if (!command.currentPassword) {
      throw new BadRequestException(AUTH_MESSAGES.currentPasswordRequired);
    }
    if (await this.isLocked(email, now)) {
      throw new HttpException(AUTH_MESSAGES.locked, HttpStatus.TOO_MANY_REQUESTS);
    }
    if (!(await this.hasher.verify(passwordHash, command.currentPassword))) {
      await this.attempts.record({
        email,
        ip: command.ip,
        userAgent: command.userAgent,
        success: false,
        reason: 'invalid_credentials',
      });
      throw new BadRequestException(AUTH_MESSAGES.currentPasswordInvalid);
    }
  }

  private async isLocked(email: string, now: Date): Promise<boolean> {
    const since = new Date(now.getTime() - this.policy.lockWindow * 1000);
    const failures = await this.attempts.findRecentFailures(email, since);
    return (
      computeLockedUntil(failures, this.policy.maxFailedAttempts, this.policy.lockDuration, now) !==
      null
    );
  }
}
