import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import type { Env } from './config/env.schema.js';
import { validateEnv } from './config/env.validation.js';
import { AuditModule } from './modules/audit/audit.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { SessionAuthGuard } from './modules/auth/interface/session-auth.guard.js';
import { BookingsModule } from './modules/bookings/bookings.module.js';
import { CatalogsModule } from './modules/catalogs/catalogs.module.js';
import { DeparturesModule } from './modules/departures/departures.module.js';
import { DestinationsModule } from './modules/destinations/destinations.module.js';
import { ExchangeRatesModule } from './modules/exchange-rates/exchange-rates.module.js';
import { FaresModule } from './modules/fares/fares.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { MediaModule } from './modules/media/media.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { PackagesModule } from './modules/packages/packages.module.js';
import { PartnersModule } from './modules/partners/partners.module.js';
import { PaymentsModule } from './modules/payments/payments.module.js';
import { PromotionsModule } from './modules/promotions/promotions.module.js';
import { PermissionsGuard } from './modules/roles/interface/permissions.guard.js';
import { RolesModule } from './modules/roles/roles.module.js';
import { SettingsModule } from './modules/settings/settings.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { AppInfoModule } from './shared/app-info/app-info.module.js';
import { AllExceptionsFilter } from './shared/filters/all-exceptions.filter.js';
import { SENSITIVE_RATE_LIMIT_KEY } from './shared/decorators/sensitive-rate-limit.decorator.js';
import { OriginGuard } from './shared/guards/origin.guard.js';
import { RolesGuard } from './shared/guards/roles.guard.js';
import { LoggerModule } from './shared/logger/logger.module.js';
import { PrismaModule } from './shared/prisma/prisma.module.js';
import { SecurityModule } from './shared/security/security.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true, validate: validateEnv }),
    LoggerModule,
    // Rate limiting por IP: 100 peticiones por minuto en general, y un límite estricto
    // (LOGIN_RATE_LIMIT_PER_IP por LOGIN_LOCK_WINDOW) en los endpoints con @SensitiveRateLimit().
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        errorMessage: 'Demasiadas solicitudes. Intenta de nuevo en unos minutos.',
        throttlers: [
          { name: 'default', ttl: 60_000, limit: 100 },
          {
            name: 'sensitive',
            ttl: config.get('LOGIN_LOCK_WINDOW', { infer: true }) * 1000,
            limit: config.get('LOGIN_RATE_LIMIT_PER_IP', { infer: true }),
            skipIf: (context) =>
              Reflect.getMetadata(SENSITIVE_RATE_LIMIT_KEY, context.getHandler()) !== true,
          },
        ],
      }),
    }),
    AppInfoModule,
    PrismaModule,
    SecurityModule,
    // Módulos de negocio
    HealthModule,
    AuthModule,
    UsersModule,
    RolesModule,
    PackagesModule,
    DestinationsModule,
    DeparturesModule,
    FaresModule,
    PromotionsModule,
    BookingsModule,
    PaymentsModule,
    PartnersModule,
    AuditModule,
    // Módulo de cruceros (docs/cruceros)
    MediaModule,
    CatalogsModule,
    ExchangeRatesModule,
    SettingsModule,
    NotificationsModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    // Orden de los guards globales: rate limit → origen (CSRF) → sesión (salvo @Public) → roles (@Roles)
    // → permisos (@RequirePermission, HU-CRU-51).
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: OriginGuard },
    { provide: APP_GUARD, useClass: SessionAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AppModule {}
