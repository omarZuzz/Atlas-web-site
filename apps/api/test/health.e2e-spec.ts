import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { healthResponseSchema } from '@atlas/shared';
import { validateEnv } from '../src/config/env.validation.js';
import { CheckHealthUseCase } from '../src/modules/health/application/check-health.use-case.js';
import { DATABASE_HEALTH_INDICATOR } from '../src/modules/health/domain/database-health-indicator.js';
import { HealthController } from '../src/modules/health/interface/health.controller.js';
import { APP_VERSION } from '../src/shared/app-info/app-info.js';
import { JwtAuthGuard } from '../src/shared/guards/jwt-auth.guard.js';
import { SecurityModule } from '../src/shared/security/security.module.js';

/** Prueba HTTP del endpoint público /health con la base simulada (no requiere MySQL). */
describe('GET /api/v1/health (e2e)', () => {
  let app: INestApplication;
  const isReachable = jest.fn<Promise<boolean>, []>();

  beforeAll(async () => {
    Object.assign(process.env, {
      NODE_ENV: 'test',
      DATABASE_URL: 'mysql://user:pass@localhost:3306/atlas',
      JWT_ACCESS_SECRET: 'a'.repeat(32),
      JWT_REFRESH_SECRET: 'b'.repeat(32),
      TWO_FACTOR_ENCRYPTION_KEY: 'f'.repeat(64),
      WEB_REVALIDATE_URL: 'http://localhost:3000/_internal/revalidate',
      REVALIDATE_SECRET: 'c'.repeat(32),
    });

    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, validate: validateEnv }),
        SecurityModule,
      ],
      controllers: [HealthController],
      providers: [
        CheckHealthUseCase,
        { provide: DATABASE_HEALTH_INDICATOR, useValue: { isReachable } },
        { provide: APP_VERSION, useValue: '9.9.9' },
        { provide: APP_GUARD, useClass: JwtAuthGuard },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('responde 200 con db "ok" y cumple el contrato compartido, sin sesión', async () => {
    isReachable.mockResolvedValueOnce(true);
    const res = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    expect(healthResponseSchema.parse(res.body)).toMatchObject({
      status: 'ok',
      db: 'ok',
      version: '9.9.9',
    });
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('responde db "error" cuando la base no está disponible', async () => {
    isReachable.mockResolvedValueOnce(false);
    const res = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    expect(res.body).toMatchObject({ status: 'ok', db: 'error' });
  });
});
