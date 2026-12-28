import { Controller, Get, type INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { adminLoginResponseSchema, adminMeResponseSchema, SESSION_COOKIES } from '@atlas/shared';
import { validateEnv } from '../src/config/env.validation.js';
import { AuditService } from '../src/modules/audit/application/audit.service.js';
import { ChangePasswordUseCase } from '../src/modules/auth/application/change-password.use-case.js';
import { GetSessionProfileUseCase } from '../src/modules/auth/application/get-session-profile.use-case.js';
import { LoginUseCase } from '../src/modules/auth/application/login.use-case.js';
import { LogoutUseCase } from '../src/modules/auth/application/logout.use-case.js';
import { ValidateSessionUseCase } from '../src/modules/auth/application/validate-session.use-case.js';
import { AUTH_POLICY } from '../src/modules/auth/domain/auth-policy.js';
import { LOGIN_ATTEMPT_REPOSITORY } from '../src/modules/auth/domain/login-attempt.js';
import { SESSION_REPOSITORY } from '../src/modules/auth/domain/session.js';
import { AdminAuthController } from '../src/modules/auth/interface/admin-auth.controller.js';
import { SessionAuthGuard } from '../src/modules/auth/interface/session-auth.guard.js';
import { SessionCookie } from '../src/modules/auth/interface/session-cookie.js';
import { RolePermissionsService } from '../src/modules/roles/application/role-permissions.service.js';
import { ROLE_PERMISSION_REPOSITORY } from '../src/modules/roles/domain/role-permission.repository.js';
import { UserAccountsService } from '../src/modules/users/application/user-accounts.service.js';
import { AllExceptionsFilter } from '../src/shared/filters/all-exceptions.filter.js';
import { OriginGuard } from '../src/shared/guards/origin.guard.js';
import { PASSWORD_HASHER } from '../src/shared/security/password-hasher.js';
import {
  buildUser,
  FakeAudit,
  fakeHasher,
  FakeUsers,
  InMemoryLoginAttempts,
  InMemorySessions,
  testPolicy,
} from './fakes/auth-fakes.js';
import { InMemoryRolePermissions } from './fakes/roles-fakes.js';

/** Endpoint cualquiera del panel para probar el bloqueo de HU-PWD-02. */
@Controller('admin/demo')
class DemoController {
  @Get()
  ok(): { ok: true } {
    return { ok: true };
  }
}

/** HU-AUT-01 a 04 y HU-PWD-02 por HTTP, con repositorios en memoria (no requiere MySQL). */
describe('Autenticación del panel /api/v1/admin/auth (e2e)', () => {
  let app: INestApplication;
  const audit = new FakeAudit();
  const credentials = { email: 'ana@atlastravel.cl', password: 'clave-segura-123' };

  beforeAll(async () => {
    Object.assign(process.env, {
      NODE_ENV: 'test',
      DATABASE_URL: 'mysql://user:pass@localhost:3306/atlas',
      TWO_FACTOR_ENCRYPTION_KEY: 'f'.repeat(64),
      WEB_REVALIDATE_URL: 'http://localhost:3000/_internal/revalidate',
      REVALIDATE_SECRET: 'c'.repeat(32),
      CRON_TOKEN: 'k'.repeat(32),
      CORS_ORIGINS: 'http://localhost:3000',
    });

    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, validate: validateEnv }),
      ],
      controllers: [AdminAuthController, DemoController],
      providers: [
        LoginUseCase,
        LogoutUseCase,
        ChangePasswordUseCase,
        ValidateSessionUseCase,
        GetSessionProfileUseCase,
        RolePermissionsService,
        { provide: ROLE_PERMISSION_REPOSITORY, useValue: new InMemoryRolePermissions() },
        SessionCookie,
        {
          provide: UserAccountsService,
          useValue: new FakeUsers([
            buildUser(),
            buildUser({ id: 'user-2', email: 'nuevo@atlastravel.cl', mustChangePassword: true }),
          ]),
        },
        { provide: AuditService, useValue: audit },
        { provide: PASSWORD_HASHER, useValue: fakeHasher },
        { provide: SESSION_REPOSITORY, useValue: new InMemorySessions() },
        { provide: LOGIN_ATTEMPT_REPOSITORY, useValue: new InMemoryLoginAttempts() },
        { provide: AUTH_POLICY, useValue: testPolicy },
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
        { provide: APP_GUARD, useClass: OriginGuard },
        { provide: APP_GUARD, useClass: SessionAuthGuard },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const sessionCookieOf = (res: request.Response): string => {
    const raw = res.headers['set-cookie'] as unknown as string[] | undefined;
    const cookie = raw?.find((value) => value.startsWith(`${SESSION_COOKIES.admin}=`));
    if (!cookie) throw new Error('No se emitió la cookie de sesión');
    return cookie;
  };

  it('sin sesión, /me responde 401 en JSON sin datos (HU-AUT-02)', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/admin/auth/me').expect(401);
    expect(res.body).toMatchObject({ statusCode: 401, message: 'Sesión requerida' });
    expect(res.body).not.toHaveProperty('user');
  });

  it('valida la entrada en el backend (RNF-05)', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/admin/auth/login')
      .send({ email: 'no-es-email', password: '' })
      .expect(400);
    await request(app.getHttpServer())
      .post('/api/v1/admin/auth/login')
      .send({ ...credentials, rol: 'ADMIN' })
      .expect(400);
  });

  it('rechaza credenciales inválidas con 401 y mensaje genérico', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/admin/auth/login')
      .send({ ...credentials, password: 'incorrecta' })
      .expect(401);
    expect(res.body.message).toBe('Email o contraseña incorrectos.');
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('rechaza un login desde otro origen (RNF-03, CSRF)', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/admin/auth/login')
      .set('Origin', 'https://malicioso.com')
      .send(credentials)
      .expect(403);
  });

  it('inicia sesión, usa la sesión y la cierra en el servidor (HU-AUT-01 y 03)', async () => {
    const login = await request(app.getHttpServer())
      .post('/api/v1/admin/auth/login')
      .set('Origin', 'http://localhost:3000')
      .send({ ...credentials, email: '  ANA@atlastravel.cl ' })
      .expect(200);

    expect(adminLoginResponseSchema.parse(login.body).user).toMatchObject({ id: 'user-1' });
    expect(login.body.user).not.toHaveProperty('passwordHash');
    expect(login.headers['cache-control']).toBe('no-store');

    const cookie = sessionCookieOf(login);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).not.toMatch(/Expires=/i);

    const me = await request(app.getHttpServer())
      .get('/api/v1/admin/auth/me')
      .set('Cookie', cookie)
      .expect(200);
    expect(adminMeResponseSchema.parse(me.body).user.email).toBe('ana@atlastravel.cl');

    const logout = await request(app.getHttpServer())
      .post('/api/v1/admin/auth/logout')
      .set('Cookie', cookie)
      .expect(204);
    expect(sessionCookieOf(logout)).toMatch(/Expires=Thu, 01 Jan 1970/);

    // La cookie robada ya no sirve: la sesión se invalidó en el servidor.
    await request(app.getHttpServer())
      .get('/api/v1/admin/auth/me')
      .set('Cookie', cookie)
      .expect(401);
    expect(audit.actions()).toEqual(
      expect.arrayContaining(['auth.login_failed', 'auth.login', 'auth.logout']),
    );
  });

  it('con «Recordarme» la cookie es persistente', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/admin/auth/login')
      .send({ ...credentials, remember: true })
      .expect(200);
    expect(sessionCookieOf(res)).toMatch(/Expires=/i);
  });

  it('responde 429 tras 5 intentos fallidos (HU-AUT-04)', async () => {
    const bad = { email: 'otro@atlastravel.cl', password: 'incorrecta' };
    for (let i = 0; i < 5; i += 1) {
      await request(app.getHttpServer()).post('/api/v1/admin/auth/login').send(bad).expect(401);
    }
    const res = await request(app.getHttpServer())
      .post('/api/v1/admin/auth/login')
      .send(bad)
      .expect(429);
    expect(res.body.message).toBe('Demasiados intentos. Intenta de nuevo en unos minutos.');
  });

  it('obliga a cambiar la contraseña inicial antes de usar el panel (HU-PWD-02)', async () => {
    const server = app.getHttpServer();
    const login = await request(server)
      .post('/api/v1/admin/auth/login')
      .send({ email: 'nuevo@atlastravel.cl', password: 'clave-segura-123' })
      .expect(200);
    expect(login.body.mustChangePassword).toBe(true);
    const cookie = sessionCookieOf(login);

    const me = await request(server).get('/api/v1/admin/auth/me').set('Cookie', cookie).expect(200);
    expect(adminMeResponseSchema.parse(me.body).mustChangePassword).toBe(true);

    const blocked = await request(server)
      .get('/api/v1/admin/demo')
      .set('Cookie', cookie)
      .expect(403);
    expect(blocked.body.message).toBe('Debes cambiar tu contraseña antes de continuar.');

    const weak = await request(server)
      .post('/api/v1/admin/auth/change-password')
      .set('Cookie', cookie)
      .send({ newPassword: 'clave-segura-123' })
      .expect(400);
    expect(weak.body.message).toBe('La nueva contraseña debe ser distinta de la actual.');

    await request(server)
      .post('/api/v1/admin/auth/change-password')
      .set('Cookie', cookie)
      .send({ newPassword: 'Mi nueva clave 2027' })
      .expect(204);

    const after = await request(server)
      .get('/api/v1/admin/auth/me')
      .set('Cookie', cookie)
      .expect(200);
    expect(after.body.mustChangePassword).toBe(false);
    await request(server).get('/api/v1/admin/demo').set('Cookie', cookie).expect(200);
    expect(audit.actions()).toContain('auth.password_changed');
  });
});
