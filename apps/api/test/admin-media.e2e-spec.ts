import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { mediaFileSchema, mediaListResponseSchema, RoleName, SESSION_COOKIES } from '@atlas/shared';
import { validateEnv } from '../src/config/env.validation.js';
import { AuditService } from '../src/modules/audit/application/audit.service.js';
import { GetSessionProfileUseCase } from '../src/modules/auth/application/get-session-profile.use-case.js';
import { LoginUseCase } from '../src/modules/auth/application/login.use-case.js';
import { ChangePasswordUseCase } from '../src/modules/auth/application/change-password.use-case.js';
import { LogoutUseCase } from '../src/modules/auth/application/logout.use-case.js';
import { ValidateSessionUseCase } from '../src/modules/auth/application/validate-session.use-case.js';
import { AUTH_POLICY } from '../src/modules/auth/domain/auth-policy.js';
import { LOGIN_ATTEMPT_REPOSITORY } from '../src/modules/auth/domain/login-attempt.js';
import { SESSION_REPOSITORY } from '../src/modules/auth/domain/session.js';
import { AdminAuthController } from '../src/modules/auth/interface/admin-auth.controller.js';
import { SessionAuthGuard } from '../src/modules/auth/interface/session-auth.guard.js';
import { SessionCookie } from '../src/modules/auth/interface/session-cookie.js';
import { DeleteMediaUseCase } from '../src/modules/media/application/delete-media.use-case.js';
import { GetMediaContentUseCase } from '../src/modules/media/application/get-media-content.use-case.js';
import { ListMediaUseCase } from '../src/modules/media/application/list-media.use-case.js';
import { MediaUsageRegistry } from '../src/modules/media/application/media-usage.registry.js';
import { UpdateMediaAltTextUseCase } from '../src/modules/media/application/update-media-alt-text.use-case.js';
import { UploadMediaUseCase } from '../src/modules/media/application/upload-media.use-case.js';
import { MEDIA_REPOSITORY } from '../src/modules/media/domain/media-file.js';
import {
  IMAGE_INSPECTOR,
  STORAGE_ADAPTER,
  SVG_SANITIZER,
} from '../src/modules/media/domain/media-ports.js';
import { ImageSizeInspector } from '../src/modules/media/infrastructure/image-size.inspector.js';
import { SanitizeHtmlSvgSanitizer } from '../src/modules/media/infrastructure/sanitize-html-svg.sanitizer.js';
import { AdminMediaController } from '../src/modules/media/interface/admin-media.controller.js';
import { MediaFilesController } from '../src/modules/media/interface/media-files.controller.js';
import { RolePermissionsService } from '../src/modules/roles/application/role-permissions.service.js';
import { ROLE_PERMISSION_REPOSITORY } from '../src/modules/roles/domain/role-permission.repository.js';
import { PermissionsGuard } from '../src/modules/roles/interface/permissions.guard.js';
import { UserAccountsService } from '../src/modules/users/application/user-accounts.service.js';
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
import { InMemoryMedia, InMemoryStorage, pdfBytes, pngOf, svgBytes } from './fakes/media-fakes.js';
import { InMemoryRolePermissions } from './fakes/roles-fakes.js';

/** HU-CRU-50 por HTTP, con repositorio y almacenamiento en memoria (no requiere MySQL). */
describe('Biblioteca de archivos (e2e)', () => {
  let app: INestApplication;
  const audit = new FakeAudit();
  const media = new InMemoryMedia();
  const storage = new InMemoryStorage();
  const usages = new MediaUsageRegistry();
  const usedIds = new Set<string>();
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
    usages.register({
      findUsages: (id) =>
        Promise.resolve(usedIds.has(id) ? [{ label: 'Naviera «MSC Cruceros» (logo)' }] : []),
    });

    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, validate: validateEnv }),
      ],
      controllers: [AdminAuthController, AdminMediaController, MediaFilesController],
      providers: [
        LoginUseCase,
        LogoutUseCase,
        ChangePasswordUseCase,
        ValidateSessionUseCase,
        GetSessionProfileUseCase,
        SessionCookie,
        RolePermissionsService,
        UploadMediaUseCase,
        ListMediaUseCase,
        UpdateMediaAltTextUseCase,
        DeleteMediaUseCase,
        GetMediaContentUseCase,
        { provide: MediaUsageRegistry, useValue: usages },
        { provide: MEDIA_REPOSITORY, useValue: media },
        { provide: STORAGE_ADAPTER, useValue: storage },
        { provide: IMAGE_INSPECTOR, useClass: ImageSizeInspector },
        { provide: SVG_SANITIZER, useClass: SanitizeHtmlSvgSanitizer },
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

  const upload = (
    profile: string,
    data: Buffer,
    filename: string,
    role: RoleName = RoleName.ADMIN,
  ) =>
    request(app.getHttpServer())
      .post('/api/v1/admin/media')
      .set('Cookie', cookies[role] ?? '')
      .field('profile', profile)
      .attach('file', data, filename);

  it('sin sesión responde 401; un agente ve y sube (D-48), pero no edita ni borra (403)', async () => {
    await request(app.getHttpServer()).get('/api/v1/admin/media').expect(401);
    const uploaded = await upload('photo', pngOf(100, 100), 'a.png', RoleName.AGENTE).expect(201);
    await request(app.getHttpServer())
      .get('/api/v1/admin/media')
      .set('Cookie', cookies[RoleName.AGENTE] ?? '')
      .expect(200);
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/media/${uploaded.body.id}`)
      .set('Cookie', cookies[RoleName.AGENTE] ?? '')
      .send({ altText: 'x' })
      .expect(403);
    await request(app.getHttpServer())
      .delete(`/api/v1/admin/media/${uploaded.body.id}`)
      .set('Cookie', cookies[RoleName.AGENTE] ?? '')
      .expect(403);
  });

  it('sube una foto, la lista y la sirve públicamente con cabeceras seguras', async () => {
    const res = await upload('photo', pngOf(1200, 800), 'meraviglia.png').expect(201);
    const file = mediaFileSchema.parse(res.body);
    expect(file).toMatchObject({ mimeType: 'image/png', width: 1200, height: 800 });
    expect(res.body).not.toHaveProperty('storageKey');

    const list = await request(app.getHttpServer())
      .get('/api/v1/admin/media?search=meravi')
      .set('Cookie', cookies[RoleName.ADMIN] ?? '')
      .expect(200);
    expect(mediaListResponseSchema.parse(list.body).meta.totalItems).toBe(1);

    const pdfOnly = await request(app.getHttpServer())
      .get('/api/v1/admin/media?profile=pdf')
      .set('Cookie', cookies[RoleName.ADMIN] ?? '')
      .expect(200);
    expect(mediaListResponseSchema.parse(pdfOnly.body).meta.totalItems).toBe(0);

    const served = await request(app.getHttpServer()).get(file.url).expect(200);
    expect(served.headers['content-type']).toBe('image/png');
    expect(served.headers['x-content-type-options']).toBe('nosniff');
    expect(served.headers['cache-control']).toContain('immutable');
    expect(audit.actions()).toContain('media.upload');
  });

  it('rechaza un .jpg que es PDF (422) y un archivo pesado con la cifra', async () => {
    const fake = await upload('photo', pdfBytes(), 'foto.jpg').expect(422);
    expect(fake.body.message).toBe(
      'El archivo tiene extensión .jpg pero su contenido es PDF. Revisa que sea el archivo correcto.',
    );
    const heavy = Buffer.concat([pngOf(100, 100), Buffer.alloc(3 * 1024 * 1024)]);
    const big = await upload('logo', heavy, 'logo.png').expect(422);
    expect(big.body.message).toBe('El archivo pesa 3 MB; el máximo es 2 MB.');
  });

  it('valida el perfil y exige el archivo (400)', async () => {
    await upload('video', pngOf(10, 10), 'a.png').expect(400);
    await request(app.getHttpServer())
      .post('/api/v1/admin/media')
      .set('Cookie', cookies[RoleName.ADMIN] ?? '')
      .field('profile', 'photo')
      .expect(400);
  });

  it('sanea el SVG y lo sirve con una CSP restrictiva', async () => {
    const res = await upload(
      'logo',
      svgBytes('<script>alert(1)</script><circle r="4"/>'),
      'msc.svg',
    ).expect(201);
    const served = await request(app.getHttpServer()).get(res.body.url).expect(200);
    expect(served.headers['content-security-policy']).toContain("default-src 'none'");
    const stored = [...storage.objects.values()].map((data) => data.toString('utf8'));
    expect(stored.some((text) => text.includes('<circle'))).toBe(true);
    expect(stored.some((text) => text.includes('script'))).toBe(false);
  });

  it('no elimina un archivo en uso (409) y sí uno libre (204)', async () => {
    const used = await upload('logo', pngOf(200, 200), 'msc.png').expect(201);
    usedIds.add(used.body.id);
    const conflict = await request(app.getHttpServer())
      .delete(`/api/v1/admin/media/${used.body.id}`)
      .set('Cookie', cookies[RoleName.ADMIN] ?? '')
      .expect(409);
    expect(conflict.body.message).toContain('Naviera «MSC Cruceros» (logo)');

    const free = await upload('photo', pngOf(300, 200), 'libre.png').expect(201);
    await request(app.getHttpServer())
      .delete(`/api/v1/admin/media/${free.body.id}`)
      .set('Cookie', cookies[RoleName.ADMIN] ?? '')
      .expect(204);
    await request(app.getHttpServer()).get(free.body.url).expect(404);
  });

  it('actualiza el texto alternativo', async () => {
    const res = await upload('photo', pngOf(300, 200), 'cabina.png').expect(201);
    const updated = await request(app.getHttpServer())
      .patch(`/api/v1/admin/media/${res.body.id}`)
      .set('Cookie', cookies[RoleName.ADMIN] ?? '')
      .send({ altText: 'Cabina interior' })
      .expect(200);
    expect(updated.body.altText).toBe('Cabina interior');
  });
});
