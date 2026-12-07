import { Inject, Injectable } from '@nestjs/common';
import { UserStatus } from '@atlas/shared';
import type { UserAccount } from '../../users/domain/user-account.js';
import { UserAccountsService } from '../../users/application/user-accounts.service.js';
import {
  isSessionActive,
  SESSION_REPOSITORY,
  sessionDeadline,
  type Session,
  type SessionRepository,
} from '../domain/session.js';
import { hashSessionToken } from '../domain/session-token.js';

/** No se reescribe `last_seen_at` en cada petición: basta con hacerlo una vez por minuto. */
const TOUCH_INTERVAL_MS = 60_000;

export interface ValidSession {
  session: Session;
  user: UserAccount;
  /** Vencimiento actualizado tras registrar la actividad. */
  expiresAt: Date;
}

/**
 * HU-AUT-02 / HU-SEG-01: valida la cookie de sesión en cada petición y renueva la inactividad.
 * Devuelve null si la sesión no existe, fue revocada, venció o el usuario ya no está activo.
 */
@Injectable()
export class ValidateSessionUseCase {
  constructor(
    private readonly users: UserAccountsService,
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
  ) {}

  async execute(token: string, now: Date = new Date()): Promise<ValidSession | null> {
    const session = await this.sessions.findById(hashSessionToken(token));
    if (!session || !isSessionActive(session, now)) return null;

    const user = await this.users.findById(session.userId);
    if (!user || user.status !== UserStatus.ACTIVE) return null;

    if (now.getTime() - session.lastSeenAt.getTime() >= TOUCH_INTERVAL_MS) {
      await this.sessions.touch(session.id, now);
      session.lastSeenAt = now;
    }

    return { session, user, expiresAt: sessionDeadline(session) };
  }
}
