import { BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import {
  buildUser,
  FakeAudit,
  fakeHasher,
  FakeUsers,
  InMemoryLoginAttempts,
  InMemorySessions,
  testPolicy,
} from '../../../../test/fakes/auth-fakes.js';
import type { AuditService } from '../../audit/application/audit.service.js';
import type { UserAccountsService } from '../../users/application/user-accounts.service.js';
import type { UserAccount } from '../../users/domain/user-account.js';
import type { Session } from '../domain/session.js';
import { ChangePasswordUseCase, type ChangePasswordCommand } from './change-password.use-case.js';

const NOW = new Date('2026-12-07T15:00:00Z');
const NEW_PASSWORD = 'Viaje a Cancún 2027';

const session = (id: string, userId = 'user-1'): Session => ({
  id,
  userId,
  ip: null,
  userAgent: null,
  remember: false,
  idleTimeout: 3600,
  lastSeenAt: NOW,
  expiresAt: new Date(NOW.getTime() + 3_600_000),
  revokedAt: null,
});

const command = (overrides: Partial<ChangePasswordCommand> = {}): ChangePasswordCommand => ({
  userId: 'user-1',
  sessionId: 'actual',
  newPassword: NEW_PASSWORD,
  ip: '10.0.0.1',
  userAgent: 'jest',
  ...overrides,
});

const setup = async (overrides: Partial<UserAccount> = {}) => {
  const user = buildUser({ mustChangePassword: true, ...overrides });
  const fakeUsers = new FakeUsers([user]);
  const audit = new FakeAudit();
  const sessions = new InMemorySessions();
  const attempts = new InMemoryLoginAttempts();
  attempts.now = NOW;
  await sessions.create(session('actual'));
  await sessions.create(session('otra'));
  await sessions.create(session('ajena', 'user-2'));
  const useCase = new ChangePasswordUseCase(
    fakeUsers as unknown as UserAccountsService,
    audit as unknown as AuditService,
    fakeHasher,
    sessions,
    attempts,
    testPolicy,
  );
  return { useCase, user, audit, sessions, attempts };
};

const messagesOf = async (promise: Promise<unknown>): Promise<string[]> => {
  try {
    await promise;
  } catch (error) {
    if (!(error instanceof BadRequestException)) throw error;
    const { message } = error.getResponse() as { message: string | string[] };
    return Array.isArray(message) ? message : [message];
  }
  throw new Error('Se esperaba un 400');
};

describe('ChangePasswordUseCase · cambio forzado (HU-PWD-02)', () => {
  it('guarda la nueva contraseña sin pedir la inicial y quita la marca', async () => {
    const { useCase, user, audit } = await setup();
    await useCase.execute(command(), NOW);

    expect(user.passwordHash).toBe(`hash:${NEW_PASSWORD}`);
    expect(user.mustChangePassword).toBe(false);
    expect(audit.entries).toEqual([
      expect.objectContaining({ action: 'auth.password_changed', after: { forced: true } }),
    ]);
  });

  it('cierra las demás sesiones del usuario y mantiene la actual (HU-SEG-02)', async () => {
    const { useCase, sessions } = await setup();
    await useCase.execute(command(), NOW);

    expect(sessions.sessions.get('actual')?.revokedAt).toBeNull();
    expect(sessions.sessions.get('otra')?.revokedAt).toEqual(NOW);
    expect(sessions.sessions.get('ajena')?.revokedAt).toBeNull();
  });

  it('exige una contraseña distinta de la inicial (criterio 3)', async () => {
    const { useCase, user } = await setup();
    await expect(
      messagesOf(useCase.execute(command({ newPassword: 'clave-segura-123' }), NOW)),
    ).resolves.toEqual(['La nueva contraseña debe ser distinta de la actual.']);
    expect(user.mustChangePassword).toBe(true);
  });

  it.each([
    ['corta1', 'al menos 10 caracteres'],
    ['solo-letras-sin-numero', 'al menos un número'],
    ['1234567890123', 'al menos una letra'],
    ['ANA@atlastravel.cl1', null],
    ['Charlie123', 'muy común'],
    [`a1${'x'.repeat(127)}`, 'superar los 128'],
  ])('aplica la política HU-PWD-04 a «%s»', async (password, expected) => {
    const { useCase } = await setup();
    const run = useCase.execute(command({ newPassword: password }), NOW);
    if (expected === null) {
      await expect(run).resolves.toBeUndefined();
      return;
    }
    const messages = await messagesOf(run);
    expect(messages.join(' ')).toContain(expected);
  });

  it('rechaza la contraseña igual al correo', async () => {
    const { useCase } = await setup({ email: 'ana2026@atlastravel.cl' });
    const messages = await messagesOf(
      useCase.execute(command({ newPassword: 'ANA2026@atlastravel.cl' }), NOW),
    );
    expect(messages).toContain('La contraseña no puede ser igual a tu correo.');
  });
});

describe('ChangePasswordUseCase · cambio voluntario (base de HU-PWD-03)', () => {
  it('pide la contraseña actual', async () => {
    const { useCase } = await setup({ mustChangePassword: false });
    await expect(messagesOf(useCase.execute(command(), NOW))).resolves.toEqual([
      'Ingresa tu contraseña actual.',
    ]);
  });

  it('cuenta la actual incorrecta como intento fallido y bloquea tras 5 (HU-AUT-04)', async () => {
    const { useCase, attempts, user } = await setup({ mustChangePassword: false });
    for (let i = 0; i < 5; i += 1) {
      await expect(
        messagesOf(useCase.execute(command({ currentPassword: 'mala' }), NOW)),
      ).resolves.toEqual(['La contraseña actual no es correcta.']);
    }
    expect(attempts.attempts).toHaveLength(5);

    const locked = useCase.execute(command({ currentPassword: 'clave-segura-123' }), NOW);
    await expect(locked).rejects.toBeInstanceOf(HttpException);
    await expect(locked).rejects.toMatchObject({ status: HttpStatus.TOO_MANY_REQUESTS });
    expect(user.passwordHash).toBe('hash:clave-segura-123');
  });

  it('cambia la contraseña con la actual correcta', async () => {
    const { useCase, user } = await setup({ mustChangePassword: false });
    await useCase.execute(command({ currentPassword: 'clave-segura-123' }), NOW);
    expect(user.passwordHash).toBe(`hash:${NEW_PASSWORD}`);
  });
});
