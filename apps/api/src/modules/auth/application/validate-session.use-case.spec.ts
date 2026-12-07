import { RoleName, UserStatus } from '@atlas/shared';
import { buildUser, FakeUsers, InMemorySessions } from '../../../../test/fakes/auth-fakes.js';
import type { UserAccountsService } from '../../users/application/user-accounts.service.js';
import type { Session } from '../domain/session.js';
import { hashSessionToken } from '../domain/session-token.js';
import { ValidateSessionUseCase } from './validate-session.use-case.js';

const NOW = new Date('2026-12-07T15:00:00Z');
const minutes = (value: number) => new Date(NOW.getTime() + value * 60_000);
const TOKEN = 'token-de-prueba';

const setup = (overrides: Partial<Session> = {}, users = [buildUser()]) => {
  const sessions = new InMemorySessions();
  void sessions.create({
    id: hashSessionToken(TOKEN),
    userId: 'user-1',
    ip: null,
    userAgent: null,
    remember: false,
    idleTimeout: 3600,
    lastSeenAt: NOW,
    expiresAt: minutes(12 * 60),
    revokedAt: null,
    ...overrides,
  });
  const useCase = new ValidateSessionUseCase(
    new FakeUsers(users) as unknown as UserAccountsService,
    sessions,
  );
  return { useCase, sessions };
};

describe('ValidateSessionUseCase (HU-AUT-02, HU-SEG-01)', () => {
  it('acepta una sesión vigente y renueva la inactividad', async () => {
    const { useCase, sessions } = setup();
    const valid = await useCase.execute(TOKEN, minutes(30));
    expect(valid?.user.id).toBe('user-1');
    expect(valid?.expiresAt).toEqual(minutes(90));
    expect(sessions.sessions.get(hashSessionToken(TOKEN))?.lastSeenAt).toEqual(minutes(30));
  });

  it('rechaza un token desconocido', async () => {
    const { useCase } = setup();
    await expect(useCase.execute('otro-token', NOW)).resolves.toBeNull();
  });

  it('vence tras la inactividad configurada', async () => {
    const { useCase } = setup();
    await expect(useCase.execute(TOKEN, minutes(61))).resolves.toBeNull();
  });

  it('vence a las 12 horas aunque haya actividad', async () => {
    const { useCase } = setup({ lastSeenAt: minutes(12 * 60 - 1) });
    await expect(useCase.execute(TOKEN, minutes(12 * 60))).resolves.toBeNull();
  });

  it('rechaza una sesión revocada (logout)', async () => {
    const { useCase } = setup({ revokedAt: NOW });
    await expect(useCase.execute(TOKEN, minutes(1))).resolves.toBeNull();
  });

  it('rechaza si el usuario fue desactivado', async () => {
    const { useCase } = setup({}, [buildUser({ status: UserStatus.INACTIVE })]);
    await expect(useCase.execute(TOKEN, minutes(1))).resolves.toBeNull();
  });

  it('aplica los roles vigentes del usuario en cada petición (HU-SEG-02 · criterio 3)', async () => {
    const { useCase } = setup({}, [buildUser({ roles: [RoleName.VENDEDOR] })]);
    expect((await useCase.execute(TOKEN, minutes(1)))?.user.roles).toEqual([RoleName.VENDEDOR]);
  });
});
