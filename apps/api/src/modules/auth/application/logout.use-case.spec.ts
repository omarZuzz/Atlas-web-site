import { FakeAudit, InMemorySessions } from '../../../../test/fakes/auth-fakes.js';
import type { AuditService } from '../../audit/application/audit.service.js';
import { hashSessionToken } from '../domain/session-token.js';
import { LogoutUseCase } from './logout.use-case.js';

const NOW = new Date('2026-12-07T15:00:00Z');

describe('LogoutUseCase (HU-AUT-03)', () => {
  it('revoca la sesión en el servidor y lo audita', async () => {
    const sessions = new InMemorySessions();
    const audit = new FakeAudit();
    await sessions.create({
      id: hashSessionToken('tok'),
      userId: 'user-1',
      ip: null,
      userAgent: null,
      remember: false,
      idleTimeout: 1800,
      lastSeenAt: NOW,
      expiresAt: NOW,
      revokedAt: null,
    });
    const useCase = new LogoutUseCase(audit as unknown as AuditService, sessions);

    await useCase.execute({ token: 'tok', ip: null, userAgent: null }, NOW);
    await useCase.execute({ token: 'tok', ip: null, userAgent: null }, NOW);

    expect(sessions.sessions.get(hashSessionToken('tok'))?.revokedAt).toEqual(NOW);
    expect(audit.actions()).toEqual(['auth.logout']);
  });

  it('no falla sin cookie o con un token desconocido', async () => {
    const useCase = new LogoutUseCase(
      new FakeAudit() as unknown as AuditService,
      new InMemorySessions(),
    );
    await expect(useCase.execute({ token: undefined, ip: null, userAgent: null })).resolves.toBe(
      undefined,
    );
    await expect(useCase.execute({ token: 'x', ip: null, userAgent: null })).resolves.toBe(
      undefined,
    );
  });
});
