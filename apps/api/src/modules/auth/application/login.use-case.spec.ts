import { HttpException, HttpStatus, UnauthorizedException } from '@nestjs/common';
import { RoleName, UserStatus } from '@atlas/shared';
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
import { hashSessionToken } from '../domain/session-token.js';
import { LoginUseCase, type LoginCommand } from './login.use-case.js';

const NOW = new Date('2026-12-07T15:00:00Z');
const minutes = (value: number) => new Date(NOW.getTime() + value * 60_000);

const command = (overrides: Partial<LoginCommand> = {}): LoginCommand => ({
  email: 'ana@atlastravel.cl',
  password: 'clave-segura-123',
  remember: false,
  ip: '10.0.0.1',
  userAgent: 'jest',
  ...overrides,
});

const setup = (users = [buildUser()]) => {
  const fakeUsers = new FakeUsers(users);
  const audit = new FakeAudit();
  const sessions = new InMemorySessions();
  const attempts = new InMemoryLoginAttempts();
  attempts.now = NOW;
  const useCase = new LoginUseCase(
    fakeUsers as unknown as UserAccountsService,
    audit as unknown as AuditService,
    fakeHasher,
    sessions,
    attempts,
    testPolicy,
  );
  return { useCase, fakeUsers, audit, sessions, attempts };
};

describe('LoginUseCase (HU-AUT-01)', () => {
  it('crea la sesión con credenciales válidas y guarda solo el hash del token', async () => {
    const { useCase, sessions, fakeUsers, audit } = setup();
    const result = await useCase.execute(command(), NOW);

    expect(result.token).toHaveLength(43);
    expect(result.session.id).toBe(hashSessionToken(result.token));
    expect(sessions.sessions.has(hashSessionToken(result.token))).toBe(true);
    expect([...sessions.sessions.keys()]).not.toContain(result.token);
    expect(result.session.idleTimeout).toBe(testPolicy.idleTtl);
    expect(result.session.expiresAt).toEqual(minutes(12 * 60));
    expect(fakeUsers.logins).toEqual(['user-1']);
    expect(audit.actions()).toEqual(['auth.login']);
  });

  it('normaliza el email: no distingue mayúsculas y recorta espacios (criterio 4)', async () => {
    const { useCase } = setup();
    await expect(
      useCase.execute(command({ email: '  ANA@AtlasTravel.CL ' }), NOW),
    ).resolves.toBeDefined();
  });

  it.each([
    ['contraseña incorrecta', [buildUser()], command({ password: 'otra-clave' })],
    ['email inexistente', [buildUser()], command({ email: 'nadie@atlastravel.cl' })],
    ['usuario inactivo', [buildUser({ status: UserStatus.INACTIVE })], command()],
  ])('responde el mismo mensaje genérico con %s (criterios 2 y 3)', async (_case, users, input) => {
    const { useCase, sessions, audit } = setup(users);
    await expect(useCase.execute(input, NOW)).rejects.toThrow(
      new UnauthorizedException('Email o contraseña incorrectos.'),
    );
    expect(sessions.sessions.size).toBe(0);
    expect(audit.actions()).toEqual(['auth.login_failed']);
    expect(JSON.stringify(audit.entries)).not.toContain(input.password);
  });

  it('usa 30 minutos de inactividad para Admin e ignora «Recordarme» (HU-AUT-05)', async () => {
    const { useCase } = setup([buildUser({ roles: [RoleName.ADMIN] })]);
    const { session } = await useCase.execute(command({ remember: true }), NOW);
    expect(session.remember).toBe(false);
    expect(session.idleTimeout).toBe(testPolicy.idleTtlAdmin);
  });

  it('con «Recordarme» la sesión dura 30 días para Agente y Vendedor', async () => {
    const { useCase } = setup();
    const { session } = await useCase.execute(command({ remember: true }), NOW);
    expect(session.remember).toBe(true);
    expect(session.expiresAt).toEqual(minutes(30 * 24 * 60));
  });

  it('devuelve si debe cambiar la contraseña (HU-PWD-02)', async () => {
    const { useCase } = setup([buildUser({ mustChangePassword: true })]);
    const { user } = await useCase.execute(command(), NOW);
    expect(user.mustChangePassword).toBe(true);
  });
});

describe('LoginUseCase · bloqueo (HU-AUT-04)', () => {
  const fail = async (ctx: ReturnType<typeof setup>, at: Date, email = 'ana@atlastravel.cl') => {
    ctx.attempts.now = at;
    await expect(ctx.useCase.execute(command({ email, password: 'mala' }), at)).rejects.toThrow(
      UnauthorizedException,
    );
  };

  it('bloquea 15 minutos tras 5 fallos, incluso con la contraseña correcta', async () => {
    const ctx = setup();
    for (let i = 0; i < 5; i += 1) await fail(ctx, minutes(i));
    expect(ctx.audit.actions()).toContain('auth.locked');

    const attempt = ctx.useCase.execute(command(), minutes(5));
    await expect(attempt).rejects.toThrow(HttpException);
    await expect(ctx.useCase.execute(command(), minutes(5))).rejects.toMatchObject({
      status: HttpStatus.TOO_MANY_REQUESTS,
      message: 'Demasiados intentos. Intenta de nuevo en unos minutos.',
    });

    ctx.attempts.now = minutes(4 + 16);
    await expect(ctx.useCase.execute(command(), minutes(4 + 16))).resolves.toBeDefined();
  });

  it('bloquea también emails que no existen, para no revelar qué cuentas hay', async () => {
    const ctx = setup();
    for (let i = 0; i < 5; i += 1) await fail(ctx, minutes(i), 'nadie@atlastravel.cl');
    await expect(
      ctx.useCase.execute(command({ email: 'nadie@atlastravel.cl' }), minutes(5)),
    ).rejects.toMatchObject({ status: HttpStatus.TOO_MANY_REQUESTS });
  });

  it('no cuenta los fallos fuera de la ventana de 15 minutos', async () => {
    const ctx = setup();
    for (let i = 0; i < 4; i += 1) await fail(ctx, minutes(i));
    await fail(ctx, minutes(20));
    ctx.attempts.now = minutes(21);
    await expect(ctx.useCase.execute(command(), minutes(21))).resolves.toBeDefined();
  });

  it('un login exitoso reinicia el contador (criterio 4)', async () => {
    const ctx = setup();
    for (let i = 0; i < 4; i += 1) await fail(ctx, minutes(i));
    ctx.attempts.now = minutes(5);
    await ctx.useCase.execute(command(), minutes(5));
    for (let i = 6; i < 10; i += 1) await fail(ctx, minutes(i));
    ctx.attempts.now = minutes(10);
    await expect(ctx.useCase.execute(command(), minutes(10))).resolves.toBeDefined();
  });
});
