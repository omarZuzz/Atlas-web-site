import { type INestApplication, type Provider, type Type, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { RoleName, SESSION_COOKIES } from '@atlas/shared';
import { validateEnv } from '../../src/config/env.validation.js';
import { AuditService } from '../../src/modules/audit/application/audit.service.js';
import { ChangePasswordUseCase } from '../../src/modules/auth/application/change-password.use-case.js';
import { GetSessionProfileUseCase } from '../../src/modules/auth/application/get-session-profile.use-case.js';
import { LoginUseCase } from '../../src/modules/auth/application/login.use-case.js';
import { LogoutUseCase } from '../../src/modules/auth/application/logout.use-case.js';
import { ValidateSessionUseCase } from '../../src/modules/auth/application/validate-session.use-case.js';
import { AUTH_POLICY } from '../../src/modules/auth/domain/auth-policy.js';
import { LOGIN_ATTEMPT_REPOSITORY } from '../../src/modules/auth/domain/login-attempt.js';
import { SESSION_REPOSITORY } from '../../src/modules/auth/domain/session.js';
import { AdminAuthController } from '../../src/modules/auth/interface/admin-auth.controller.js';
import { SessionAuthGuard } from '../../src/modules/auth/interface/session-auth.guard.js';
import { SessionCookie } from '../../src/modules/auth/interface/session-cookie.js';
import { RolePermissionsService } from '../../src/modules/roles/application/role-permissions.service.js';
import { ROLE_PERMISSION_REPOSITORY } from '../../src/modules/roles/domain/role-permission.repository.js';
import { PermissionsGuard } from '../../src/modules/roles/interface/permissions.guard.js';
import { UserAccountsService } from '../../src/modules/users/application/user-accounts.service.js';
import { AllExceptionsFilter } from '../../src/shared/filters/all-exceptions.filter.js';
import { OriginGuard } from '../../src/shared/guards/origin.guard.js';
import { RolesGuard } from '../../src/shared/guards/roles.guard.js';
import { PASSWORD_HASHER } from '../../src/shared/security/password-hasher.js';
import {
  buildUser,
  FakeAudit,
  fakeHasher,
  FakeUsers,
  InMemoryLoginAttempts,
  InMemorySessions,
  testPolicy,
} from '../fakes/auth-fakes.js';
import { InMemoryRolePermissions } from '../fakes/roles-fakes.js';
import { SpyRevalidator } from '../fakes/exchange-rate-fakes.js';
import { WEB_REVALIDATOR } from '../../src/shared/web-revalidation/web-revalidator.js';

export interface AdminTestApp {
  app: INestApplication;
  audit: FakeAudit;
  /** Fichas públicas revalidadas (si la prueba no pasa su propio WEB_REVALIDATOR). */
  revalidator: SpyRevalidator;
  /** Cookie de sesión por rol (ADMIN y AGENTE, con los permisos por defecto de D-19). */
  cookies: Record<'ADMIN' | 'AGENTE', string>;
  /** `supertest` sobre el servidor; agrega la cookie del rol si se indica. */
  http: (role?: 'ADMIN' | 'AGENTE') => {
    get: (url: string) => request.Test;
    post: (url: string) => request.Test;
    put: (url: string) => request.Test;
    patch: (url: string) => request.Test;
    delete: (url: string) => request.Test;
  };
}

/**
 * App Nest para e2e del panel: sesión real (login con usuarios falsos), guards globales,
 * filtro de errores y `ValidationPipe` como en `main.ts`; sin MySQL.
 */
export async function createAdminTestApp(options: {
  controllers: Type[];
  providers: Provider[];
}): Promise<AdminTestApp> {
  Object.assign(process.env, {
    NODE_ENV: 'test',
    DATABASE_URL: 'mysql://user:pass@localhost:3306/atlas',
    TWO_FACTOR_ENCRYPTION_KEY: 'f'.repeat(64),
    WEB_REVALIDATE_URL: 'http://localhost:3000/_internal/revalidate',
    REVALIDATE_SECRET: 'c'.repeat(32),
    CRON_TOKEN: 'k'.repeat(32),
    CORS_ORIGINS: 'http://localhost:3000',
  });
  const audit = new FakeAudit();
  const revalidator = new SpyRevalidator();

  const moduleRef = await Test.createTestingModule({
    imports: [ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, validate: validateEnv })],
    controllers: [AdminAuthController, ...options.controllers],
    providers: [
      LoginUseCase,
      LogoutUseCase,
      ChangePasswordUseCase,
      ValidateSessionUseCase,
      GetSessionProfileUseCase,
      SessionCookie,
      RolePermissionsService,
      {
        provide: UserAccountsService,
        useValue: new FakeUsers([
          buildUser({ id: 'admin-1', email: 'admin@atlastravel.cl', roles: [RoleName.ADMIN] }),
          buildUser({ id: 'agente-1', email: 'agente@atlastravel.cl', roles: [RoleName.AGENTE] }),
        ]),
      },
      { provide: AuditService, useValue: audit },
      { provide: PASSWORD_HASHER, useValue: fakeHasher },
      { provide: SESSION_REPOSITORY, useValue: new InMemorySessions() },
      { provide: LOGIN_ATTEMPT_REPOSITORY, useValue: new InMemoryLoginAttempts() },
      { provide: ROLE_PERMISSION_REPOSITORY, useValue: new InMemoryRolePermissions() },
      { provide: AUTH_POLICY, useValue: testPolicy },
      { provide: WEB_REVALIDATOR, useValue: revalidator },
      { provide: APP_FILTER, useClass: AllExceptionsFilter },
      { provide: APP_GUARD, useClass: OriginGuard },
      { provide: APP_GUARD, useClass: SessionAuthGuard },
      { provide: APP_GUARD, useClass: RolesGuard },
      { provide: APP_GUARD, useClass: PermissionsGuard },
      ...options.providers,
    ],
  }).compile();

  const app = moduleRef.createNestApplication();
  app.use(cookieParser());
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  await app.init();

  const cookies = { ADMIN: '', AGENTE: '' };
  for (const [role, email] of [
    ['ADMIN', 'admin@atlastravel.cl'],
    ['AGENTE', 'agente@atlastravel.cl'],
  ] as const) {
    const res = await request(app.getHttpServer())
      .post('/api/v1/admin/auth/login')
      .send({ email, password: 'clave-segura-123' })
      .expect(200);
    const raw = res.headers['set-cookie'] as unknown as string[];
    cookies[role] = raw.find((value) => value.startsWith(`${SESSION_COOKIES.admin}=`)) ?? '';
  }

  const http: AdminTestApp['http'] = (role) => {
    const agent = request(app.getHttpServer());
    const withCookie = (test: request.Test) => (role ? test.set('Cookie', cookies[role]) : test);
    return {
      get: (url) => withCookie(agent.get(url)),
      post: (url) => withCookie(agent.post(url)),
      put: (url) => withCookie(agent.put(url)),
      patch: (url) => withCookie(agent.patch(url)),
      delete: (url) => withCookie(agent.delete(url)),
    };
  };

  return { app, audit, revalidator, cookies, http };
}
