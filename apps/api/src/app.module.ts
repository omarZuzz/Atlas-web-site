import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { validateEnv } from './config/env.validation.js';
import { AuditModule } from './modules/audit/audit.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { BookingsModule } from './modules/bookings/bookings.module.js';
import { DeparturesModule } from './modules/departures/departures.module.js';
import { DestinationsModule } from './modules/destinations/destinations.module.js';
import { FaresModule } from './modules/fares/fares.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { PackagesModule } from './modules/packages/packages.module.js';
import { PartnersModule } from './modules/partners/partners.module.js';
import { PaymentsModule } from './modules/payments/payments.module.js';
import { PromotionsModule } from './modules/promotions/promotions.module.js';
import { RolesModule } from './modules/roles/roles.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { AppInfoModule } from './shared/app-info/app-info.module.js';
import { AllExceptionsFilter } from './shared/filters/all-exceptions.filter.js';
import { JwtAuthGuard } from './shared/guards/jwt-auth.guard.js';
import { RolesGuard } from './shared/guards/roles.guard.js';
import { LoggerModule } from './shared/logger/logger.module.js';
import { PrismaModule } from './shared/prisma/prisma.module.js';
import { SecurityModule } from './shared/security/security.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true, validate: validateEnv }),
    LoggerModule,
    // Rate limiting global: 100 peticiones por minuto por IP (ajustable por endpoint con @Throttle).
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 100 }]),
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
  ],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    // Orden de los guards globales: rate limit → sesión (salvo @Public) → roles (@Roles).
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
