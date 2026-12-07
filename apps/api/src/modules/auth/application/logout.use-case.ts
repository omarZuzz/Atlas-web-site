import { Inject, Injectable } from '@nestjs/common';
import { AuditService } from '../../audit/application/audit.service.js';
import { SESSION_REPOSITORY, type SessionRepository } from '../domain/session.js';
import { hashSessionToken } from '../domain/session-token.js';

export interface LogoutCommand {
  token: string | undefined;
  ip: string | null;
  userAgent: string | null;
}

/** HU-AUT-03 · Cerrar sesión: invalida la sesión en el servidor (no solo la cookie) y la audita. */
@Injectable()
export class LogoutUseCase {
  constructor(
    private readonly audit: AuditService,
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
  ) {}

  async execute({ token, ip, userAgent }: LogoutCommand, now: Date = new Date()): Promise<void> {
    if (!token) return;
    const session = await this.sessions.findById(hashSessionToken(token));
    if (!session || session.revokedAt) return;

    await this.sessions.revoke(session.id, now);
    await this.audit.record({
      userId: session.userId,
      action: 'auth.logout',
      entity: 'user',
      entityId: session.userId,
      ip,
      userAgent,
    });
  }
}
