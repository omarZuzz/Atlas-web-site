import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.schema.js';
import { WebRevalidationModule } from '../../shared/web-revalidation/web-revalidation.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { SettingsModule } from '../settings/settings.module.js';
import { UsersModule } from '../users/users.module.js';
import { ExchangeRatesService } from './application/exchange-rates.service.js';
import { GetCurrentExchangeRateUseCase } from './application/get-current-exchange-rate.use-case.js';
import { GetExchangeSettingsUseCase } from './application/get-exchange-settings.use-case.js';
import { UpdateExchangeSettingsUseCase } from './application/update-exchange-settings.use-case.js';
import { FxSettingsReader } from './application/fx-settings.reader.js';
import { ListExchangeRateHistoryUseCase } from './application/list-exchange-rate-history.use-case.js';
import { SyncExchangeRateUseCase } from './application/sync-exchange-rate.use-case.js';
import { EXCHANGE_RATE_REPOSITORY } from './domain/exchange-rate.js';
import { EXCHANGE_RATE_SOURCE, type ExchangeRateSource } from './domain/exchange-rate-source.js';
import { BancoCentralSource } from './infrastructure/banco-central.source.js';
import { MindicadorSource } from './infrastructure/mindicador.source.js';
import { PrismaExchangeRateRepository } from './infrastructure/prisma-exchange-rate.repository.js';
import { AdminExchangeRatesController } from './interface/admin-exchange-rates.controller.js';
import { CronExchangeRateController } from './interface/cron-exchange-rate.controller.js';
import { PublicExchangeRateController } from './interface/public-exchange-rate.controller.js';

/**
 * Fuente del dólar (D-27): la API oficial del Banco Central si hay credenciales; si no, mindicador.cl.
 */
const exchangeRateSourceFactory = (config: ConfigService<Env, true>): ExchangeRateSource => {
  const user = config.get('BCCH_API_USER', { infer: true });
  const password = config.get('BCCH_API_PASSWORD', { infer: true });
  return user && password
    ? new BancoCentralSource(config.get('BCCH_API_URL', { infer: true }), user, password)
    : new MindicadorSource(config.get('FX_API_URL', { infer: true }));
};

/**
 * Módulo exchange-rates. Ver README.md.
 * Exporta `ExchangeRatesService` (tipo de cambio vigente para convertir a CLP).
 */
@Module({
  imports: [AuditModule, SettingsModule, NotificationsModule, UsersModule, WebRevalidationModule],
  controllers: [
    CronExchangeRateController,
    AdminExchangeRatesController,
    PublicExchangeRateController,
  ],
  providers: [
    ExchangeRatesService,
    FxSettingsReader,
    SyncExchangeRateUseCase,
    ListExchangeRateHistoryUseCase,
    GetExchangeSettingsUseCase,
    UpdateExchangeSettingsUseCase,
    GetCurrentExchangeRateUseCase,
    { provide: EXCHANGE_RATE_REPOSITORY, useClass: PrismaExchangeRateRepository },
    {
      provide: EXCHANGE_RATE_SOURCE,
      inject: [ConfigService],
      useFactory: exchangeRateSourceFactory,
    },
  ],
  exports: [ExchangeRatesService],
})
export class ExchangeRatesModule {}
