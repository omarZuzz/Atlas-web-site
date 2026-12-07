import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module.js';
import type { Env } from './config/env.schema.js';
import { APP_VERSION } from './shared/app-info/app-info.js';
import { setupSwagger } from './shared/swagger/setup-swagger.js';

/**
 * Punto de entrada. En cPanel (Phusion Passenger) el "Application startup file" es `dist/main.js`.
 * Passenger intercepta `listen()`, así que el puerto solo importa en desarrollo (PORT o 3001).
 */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));

  const config = app.get<ConfigService<Env, true>>(ConfigService);
  const isProduction = config.get('NODE_ENV', { infer: true }) === 'production';
  const prefix = config.get('API_PREFIX', { infer: true });
  const corsOrigins = config.get('CORS_ORIGINS', { infer: true });

  // Detrás del proxy de Passenger/Apache: necesario para obtener la IP real (rate limit, auditoría).
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: isProduction ? undefined : false }));
  app.use(cookieParser());

  app.setGlobalPrefix(prefix);

  // Mismo origen por defecto (web y API comparten dominio). Lista blanca solo si se configura.
  if (corsOrigins.length > 0) {
    app.enableCors({ origin: corsOrigins, credentials: true });
  }

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      disableErrorMessages: false,
    }),
  );

  app.enableShutdownHooks();

  if (!isProduction) {
    setupSwagger(app, prefix, app.get<string>(APP_VERSION));
  }

  await app.listen(config.get('PORT', { infer: true }));
}

void bootstrap();
