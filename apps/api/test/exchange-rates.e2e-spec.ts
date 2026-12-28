import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import {
  exchangeRateCurrentResponseSchema,
  exchangeRateHistoryResponseSchema,
  exchangeSettingsSchema,
  RoleName,
  SESSION_COOKIES,
  syncExchangeRateResponseSchema,
} from '@atlas/shared';
import { validateEnv } from '../src/config/env.validation.js';
import { AuditService } from '../src/modules/audit/application/audit.service.js';
import { GetSessionProfileUseCase } from '../src/modules/auth/application/get-session-profile.use-case.js';
import { LoginUseCase } from '../src/modules/auth/application/login.use-case.js';
import { LogoutUseCase } from '../src/modules/auth/application/logout.use-case.js';
import { ChangePasswordUseCase } from '../src/modules/auth/application/change-password.use-case.js';
import { ValidateSessionUseCase } from '../src/modules/auth/application/validate-session.use-case.js';
import { AUTH_POLICY } from '../src/modules/auth/domain/auth-policy.js';
import { LOGIN_ATTEMPT_REPOSITORY } from '../src/modules/auth/domain/login-attempt.js';
import { SESSION_REPOSITORY } from '../src/modules/auth/domain/session.js';
import { AdminAuthController } from '../src/modules/auth/interface/admin-auth.controller.js';
import { SessionAuthGuard } from '../src/modules/auth/interface/session-auth.guard.js';
import { SessionCookie } from '../src/modules/auth/interface/session-cookie.js';
import { ExchangeRatesService } from '../src/modules/exchange-rates/application/exchange-rates.service.js';
import { GetExchangeSettingsUseCase } from '../src/modules/exchange-rates/application/get-exchange-settings.use-case.js';
import { UpdateExchangeSettingsUseCase } from '../src/modules/exchange-rates/application/update-exchange-settings.use-case.js';
import { FxSettingsReader } from '../src/modules/exchange-rates/application/fx-settings.reader.js';
import { ListExchangeRateHistoryUseCase } from '../src/modules/exchange-rates/application/list-exchange-rate-history.use-case.js';
import { SyncExchangeRateUseCase } from '../src/modules/exchange-rates/application/sync-exchange-rate.use-case.js';
import { EXCHANGE_RATE_REPOSITORY } from '../src/modules/exchange-rates/domain/exchange-rate.js';
import { EXCHANGE_RATE_SOURCE } from '../src/modules/exchange-rates/domain/exchange-rate-source.js';
import { AdminExchangeRatesController } from '../src/modules/exchange-rates/interface/admin-exchange-rates.controller.js';
import { PublicExchangeRateController } from '../src/modules/exchange-rates/interface/public-exchange-rate.controller.js';
import { GetCurrentExchangeRateUseCase } from '../src/modules/exchange-rates/application/get-current-exchange-rate.use-case.js';
import { CronExchangeRateController } from '../src/modules/exchange-rates/interface/cron-exchange-rate.controller.js';
import { NotificationsService } from '../src/modules/notifications/application/notifications.service.js';
import { RolePermissionsService } from '../src/modules/roles/application/role-permissions.service.js';
import { ROLE_PERMISSION_REPOSITORY } from '../src/modules/roles/domain/role-permission.repository.js';
import { PermissionsGuard } from '../src/modules/roles/interface/permissions.guard.js';
import { SystemSettingsService } from '../src/modules/settings/application/system-settings.service.js';
import { UserAccountsService } from '../src/modules/users/application/user-accounts.service.js';
import { AllExceptionsFilter } from '../src/shared/filters/all-exceptions.filter.js';
import { CronTokenGuard } from '../src/shared/guards/cron-token.guard.js';
import { OriginGuard } from '../src/shared/guards/origin.guard.js';
import { RolesGuard } from '../src/shared/guards/roles.guard.js';
import { PASSWORD_HASHER } from '../src/shared/security/password-hasher.js';
import { WEB_REVALIDATOR } from '../src/shared/web-revalidation/web-revalidator.js';
import {
  buildUser,
  FakeAudit,
  fakeHasher,
  FakeUsers,
  InMemoryLoginAttempts,
  InMemorySessions,
  testPolicy,
} from './fakes/auth-fakes.js';
import {
  FakeNotifications,
  FakeSource,
  InMemoryExchangeRates,
  InMemorySystemSettings,
  SpyRevalidator,
} from './fakes/exchange-rate-fakes.js';
import { InMemoryRolePermissions } from './fakes/roles-fakes.js';

const CRON_TOKEN = 'k'.repeat(32);

/** HU-CRU-40, HU-CRU-41 y HU-CRU-14 por HTTP, con repositorios en memoria (sin MySQL ni red). */
describe('Tipo de cambio (e2e)', () => {
  let app: INestApplication;
  const audit = new FakeAudit();
  const rates = new InMemoryExchangeRates();
  const source = new FakeSource();
  const settings = new InMemorySystemSettings();
  const revalidator = new SpyRevalidator();
  const cookies: Partial<Record<RoleName, string>> = {};

  beforeAll(async () => {
    Object.assign(process.env, {
      NODE_ENV: 'test',
      DATABASE_URL: 'mysql://user:pass@localhost:3306/atlas',
      TWO_FACTOR_ENCRYPTION_KEY: 'f'.repeat(64),
      WEB_REVALIDATE_URL: 'http://localhost:3000/_internal/revalidate',
      REVALIDATE_SECRET: 'c'.repeat(32),
      CRON_TOKEN,
      CORS_ORIGINS: 'http://localhost:3000',
    });

    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, validate: validateEnv }),
      ],
      controllers: [
        AdminAuthController,
        CronExchangeRateController,
        AdminExchangeRatesController,
        PublicExchangeRateController,
      ],
      providers: [
        LoginUseCase,
        LogoutUseCase,
        ChangePasswordUseCase,
        ValidateSessionUseCase,
        GetSessionProfileUseCase,
        SessionCookie,
        RolePermissionsService,
        CronTokenGuard,
        ExchangeRatesService,
        FxSettingsReader,
        SyncExchangeRateUseCase,
        ListExchangeRateHistoryUseCase,
        GetExchangeSettingsUseCase,
        UpdateExchangeSettingsUseCase,
        GetCurrentExchangeRateUseCase,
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
        { provide: EXCHANGE_RATE_REPOSITORY, useValue: rates },
        { provide: EXCHANGE_RATE_SOURCE, useValue: source },
        { provide: SystemSettingsService, useValue: settings },
        { provide: NotificationsService, useValue: new FakeNotifications() },
        { provide: WEB_REVALIDATOR, useValue: revalidator },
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
    ] as const) {
      const res = await request(app.getHttpServer())
        .post('/api/v1/admin/auth/login')
        .send({ email, password: 'clave-segura-123' })
        .expect(200);
      const raw = res.headers['set-cookie'] as unknown as string[];
      cookies[role] = raw.find((value) => value.startsWith(`${SESSION_COOKIES.admin}=`));
    }
  });

  afterAll(async () => {
    await app.close();
  });

  const server = () => app.getHttpServer();
  const sync = () => request(server()).post('/api/v1/internal/cron/sync-exchange-rate');

  describe('POST /internal/cron/sync-exchange-rate (HU-CRU-40)', () => {
    it('sin token o con un token incorrecto responde 401 y no consulta la fuente', async () => {
      await sync().expect(401);
      const res = await sync().set('X-Cron-Token', 'x'.repeat(32)).expect(401);
      expect(res.body.message).toBe('Token de tarea programada inválido.');
      expect(source.calls).toBe(0);
    });

    it('con el token guarda el dólar y es idempotente dentro de fx.refresh_minutes', async () => {
      const first = await sync().set('X-Cron-Token', CRON_TOKEN).expect(200);
      expect(syncExchangeRateResponseSchema.parse(first.body)).toMatchObject({
        status: 'valid',
        rate: '950.1200',
      });
      const second = await sync().set('X-Cron-Token', CRON_TOKEN).expect(200);
      expect(second.body.status).toBe('skipped');
      expect(source.calls).toBe(1);
      expect(revalidator.exchangeRate).toBe(1);
      expect(audit.actions()).toContain('cron.sync-exchange-rate');
    });
  });

  describe('GET /admin/exchange-rates/history (HU-CRU-40 · criterio 5)', () => {
    const history = (role?: RoleName, query = '') => {
      const req = request(server()).get(`/api/v1/admin/exchange-rates/history${query}`);
      return role ? req.set('Cookie', cookies[role] ?? '') : req;
    };

    it('exige sesión (401) y el permiso settings.exchange (403)', async () => {
      await history().expect(401);
      await history(RoleName.AGENTE).expect(403);
    });

    it('lista los intentos paginados, sin la respuesta cruda de la fuente', async () => {
      const res = await history(RoleName.ADMIN, '?page=1&pageSize=10').expect(200);
      const body = exchangeRateHistoryResponseSchema.parse(res.body);
      expect(body.meta).toEqual({ page: 1, pageSize: 10, totalItems: 1, totalPages: 1 });
      expect(body.data[0]).toMatchObject({ rate: '950.1200', isValid: true, source: 'fake' });
      expect(res.body.data[0]).not.toHaveProperty('rawPayload');
    });

    it('valida la paginación (400)', async () => {
      await history(RoleName.ADMIN, '?pageSize=500').expect(400);
    });
  });

  describe('GET y PUT /admin/settings/exchange (HU-CRU-41)', () => {
    const path = '/api/v1/admin/settings/exchange';
    const put = (role: RoleName, body: object) =>
      request(server())
        .put(path)
        .set('Cookie', cookies[role] ?? '')
        .send(body);

    it('exige sesión (401) y el permiso settings.exchange (403)', async () => {
      await request(server()).get(path).expect(401);
      await request(server()).put(path).send({ spreadPct: 1, rounding: 'NONE' }).expect(401);
      await request(server())
        .get(path)
        .set('Cookie', cookies[RoleName.AGENTE] ?? '')
        .expect(403);
      await put(RoleName.AGENTE, { spreadPct: 1, rounding: 'NONE' }).expect(403);
    });

    it.each([
      [{ spreadPct: 11, rounding: 'THOUSAND' }, 'El margen debe estar entre 0 % y 10 %.'],
      [{ spreadPct: 1.234, rounding: 'THOUSAND' }, 'El margen admite hasta 2 decimales.'],
      [{ spreadPct: 1, rounding: 'CIEN' }, 'Elige un redondeo: sin redondeo, a mil o a diez mil.'],
      [
        { spreadPct: 1, rounding: 'THOUSAND', manualRate: 95 },
        'El valor manual debe estar entre $500 y $2.000 por dólar.',
      ],
      [{ spreadPct: 1, rounding: 'THOUSAND', margen: 3 }, 'property margen should not exist'],
    ])('valida la entrada (400): %p', async (body, message) => {
      const res = await put(RoleName.ADMIN, body).expect(400);
      expect(res.body.message).toContain(message);
    });

    it('guarda, audita y aplica el valor manual', async () => {
      const res = await put(RoleName.ADMIN, {
        spreadPct: 2,
        rounding: 'THOUSAND',
        manualRate: 980.5,
      }).expect(200);
      expect(exchangeSettingsSchema.parse(res.body)).toMatchObject({
        spreadPct: 2,
        manualRate: '980.5000',
        current: { rate: '980.5000', isManual: true, spreadPct: 2 },
      });
      expect(settings.store.get('fx.manual_rate')?.updatedById).toBe('admin-1');
      expect(audit.actions()).toContain('settings.exchange.update');

      const read = await request(server())
        .get(path)
        .set('Cookie', cookies[RoleName.ADMIN] ?? '')
        .expect(200);
      expect(read.body.current.isManual).toBe(true);
    });
  });

  describe('GET /exchange-rate/current (HU-CRU-14)', () => {
    it('es público y entrega solo lo necesario para convertir', async () => {
      await request(server())
        .put('/api/v1/admin/settings/exchange')
        .set('Cookie', cookies[RoleName.ADMIN] ?? '')
        .send({ spreadPct: 2, rounding: 'THOUSAND', manualRate: 990 })
        .expect(200);

      const res = await request(server()).get('/api/v1/exchange-rate/current').expect(200);
      expect(res.headers['cache-control']).toBe('public, max-age=60');
      expect(exchangeRateCurrentResponseSchema.strict().parse(res.body).current).toMatchObject({
        rate: '990.0000',
        spreadPct: 2,
        rounding: 'THOUSAND',
        isManual: true,
      });
      expect(Object.keys(res.body.current).sort()).toEqual(
        ['isManual', 'rate', 'referenceAt', 'rounding', 'source', 'spreadPct'].sort(),
      );
    });
  });
});
