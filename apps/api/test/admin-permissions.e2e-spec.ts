import { Controller, Get, type INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import {
  adminMeResponseSchema,
  PermissionKey,
  RoleName,
  rolePermissionsMatrixSchema,
  SESSION_COOKIES,
} from '@atlas/shared';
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
import { ListRolePermissionsUseCase } from '../src/modules/roles/application/list-role-permissions.use-case.js';
import { RolePermissionsService } from '../src/modules/roles/application/role-permissions.service.js';
import { UpdateRolePermissionsUseCase } from '../src/modules/roles/application/update-role-permissions.use-case.js';
import { ROLE_PERMISSION_REPOSITORY } from '../src/modules/roles/domain/role-permission.repository.js';
import { AdminRolePermissionsController } from '../src/modules/roles/interface/admin-role-permissions.controller.js';
import { PermissionsGuard } from '../src/modules/roles/interface/permissions.guard.js';
import { UserAccountsService } from '../src/modules/users/application/user-accounts.service.js';
import { RequirePermission } from '../src/shared/decorators/require-permission.decorator.js';
import { AllExceptionsFilter } from '../src/shared/filters/all-exceptions.filter.js';
import { OriginGuard } from '../src/shared/guards/origin.guard.js';
import { RolesGuard } from '../src/shared/guards/roles.guard.js';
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

/** Endpoints de ejemplo protegidos con permisos del módulo. */
@Controller('admin/demo')
class DemoController {
  @RequirePermission(PermissionKey.CATALOGS_MANAGE)
  @Get('catalogs')
  catalogs(): { ok: true } {
    return { ok: true };
  }

  @RequirePermission(PermissionKey.PACKAGES_VIEW)
  @Get('packages')
  packages(): { ok: true } {
    return { ok: true };
  }
}

/** HU-CRU-51 por HTTP, con repositorios en memoria (no requiere MySQL). */
describe('Permisos del módulo por rol (e2e)', () => {
  let app: INestApplication;
  const audit = new FakeAudit();
  const rolePermissions = new InMemoryRolePermissions();
  const password = 'clave-segura-123';
  const cookies: Partial<Record<RoleName, string>> = {};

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
      controllers: [AdminAuthController, AdminRolePermissionsController, DemoController],
      providers: [
        LoginUseCase,
        LogoutUseCase,
        ChangePasswordUseCase,
        ValidateSessionUseCase,
        GetSessionProfileUseCase,
        SessionCookie,
        RolePermissionsService,
        ListRolePermissionsUseCase,
        UpdateRolePermissionsUseCase,
        {
          provide: UserAccountsService,
          useValue: new FakeUsers([
            buildUser({ id: 'admin-1', email: 'admin@atlastravel.cl', roles: [RoleName.ADMIN] }),
            buildUser({ id: 'agente-1', email: 'agente@atlastravel.cl', roles: [RoleName.AGENTE] }),
            buildUser({
              id: 'vendedor-1',
              email: 'vendedor@atlastravel.cl',
              roles: [RoleName.VENDEDOR],
            }),
          ]),
        },
        { provide: AuditService, useValue: audit },
        { provide: PASSWORD_HASHER, useValue: fakeHasher },
        { provide: SESSION_REPOSITORY, useValue: new InMemorySessions() },
        { provide: LOGIN_ATTEMPT_REPOSITORY, useValue: new InMemoryLoginAttempts() },
        { provide: ROLE_PERMISSION_REPOSITORY, useValue: rolePermissions },
        { provide: AUTH_POLICY, useValue: testPolicy },
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
        { provide: APP_GUARD, useClass: OriginGuard },
        { provide: APP_GUARD, useClass: SessionAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
        { provide: APP_GUARD, useClass: PermissionsGuard },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    for (const [role, email] of [
      [RoleName.ADMIN, 'admin@atlastravel.cl'],
      [RoleName.AGENTE, 'agente@atlastravel.cl'],
      [RoleName.VENDEDOR, 'vendedor@atlastravel.cl'],
    ] as const) {
      const res = await request(app.getHttpServer())
        .post('/api/v1/admin/auth/login')
        .send({ email, password })
        .expect(200);
      const raw = res.headers['set-cookie'] as unknown as string[];
      cookies[role] = raw.find((value) => value.startsWith(`${SESSION_COOKIES.admin}=`));
    }
  });

  afterAll(async () => {
    await app.close();
  });

  const get = (path: string, role?: RoleName) => {
    const req = request(app.getHttpServer()).get(`/api/v1${path}`);
    return role ? req.set('Cookie', cookies[role] ?? '') : req;
  };

  const putPermissions = (role: RoleName, body: object) =>
    request(app.getHttpServer())
      .put('/api/v1/admin/roles/permissions')
      .set('Cookie', cookies[role] ?? '')
      .send(body);

  it('sin sesión responde 401 (RNF-CRU-01)', async () => {
    await get('/admin/demo/catalogs').expect(401);
    await get('/admin/roles/permissions').expect(401);
  });

  it('un agente recibe 403 en un endpoint con catalogs.manage (criterio 1)', async () => {
    const res = await get('/admin/demo/catalogs', RoleName.AGENTE).expect(403);
    expect(res.body).toMatchObject({
      statusCode: 403,
      message: 'No tienes permiso para esta acción.',
    });
    await get('/admin/demo/catalogs', RoleName.ADMIN).expect(200);
    await get('/admin/demo/packages', RoleName.AGENTE).expect(200);
    await get('/admin/demo/packages', RoleName.VENDEDOR).expect(403);
  });

  it('/me entrega los permisos de la sesión para ocultar acciones (criterio 2)', async () => {
    const res = await get('/admin/auth/me', RoleName.AGENTE).expect(200);
    expect(adminMeResponseSchema.parse(res.body).permissions).toEqual([
      'bookings.manage',
      'bookings.view',
      'packages.create',
      'packages.edit',
      'packages.view',
    ]);
  });

  it('solo el Administrador ve y cambia la matriz de permisos', async () => {
    const res = await get('/admin/roles/permissions', RoleName.ADMIN).expect(200);
    expect(rolePermissionsMatrixSchema.parse(res.body).roles).toHaveLength(3);
    await get('/admin/roles/permissions', RoleName.AGENTE).expect(403);
    await putPermissions(RoleName.AGENTE, { role: 'AGENTE', permissions: [] }).expect(403);
  });

  it('quitar un permiso del rol se aplica en la siguiente petición y queda auditado (criterios 3 y 4)', async () => {
    await get('/admin/demo/packages', RoleName.AGENTE).expect(200);

    const res = await putPermissions(RoleName.ADMIN, {
      role: 'AGENTE',
      permissions: ['packages.create', 'packages.edit'],
    }).expect(200);
    expect(
      rolePermissionsMatrixSchema.parse(res.body).roles.find((role) => role.name === 'AGENTE')
        ?.permissions,
    ).toEqual(['packages.create', 'packages.edit']);

    // Misma cookie, sin volver a iniciar sesión.
    await get('/admin/demo/packages', RoleName.AGENTE).expect(403);
    expect(audit.entries.at(-1)).toMatchObject({
      userId: 'admin-1',
      action: 'role.permissions.update',
      entityId: 'AGENTE',
      after: { permissions: ['packages.create', 'packages.edit'] },
    });
  });

  it('valida la entrada (400) y no permite cambiar al Administrador (422)', async () => {
    await putPermissions(RoleName.ADMIN, {
      role: 'AGENTE',
      permissions: ['packages.approve'],
    }).expect(400);
    await putPermissions(RoleName.ADMIN, { role: 'JEFE', permissions: [] }).expect(400);
    await putPermissions(RoleName.ADMIN, {
      role: 'AGENTE',
      permissions: [],
      extra: true,
    }).expect(400);
    const res = await putPermissions(RoleName.ADMIN, { role: 'ADMIN', permissions: [] }).expect(
      422,
    );
    expect(res.body.message).toMatch(/Administrador no se pueden modificar/);
  });
});
