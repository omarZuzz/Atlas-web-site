import { Module } from '@nestjs/common';
import { CheckHealthUseCase } from './application/check-health.use-case.js';
import { DATABASE_HEALTH_INDICATOR } from './domain/database-health-indicator.js';
import { PrismaDatabaseHealthIndicator } from './infrastructure/prisma-database-health.indicator.js';
import { HealthController } from './interface/health.controller.js';

@Module({
  controllers: [HealthController],
  providers: [
    CheckHealthUseCase,
    // Inversión de dependencias: el caso de uso depende del token, no de Prisma.
    { provide: DATABASE_HEALTH_INDICATOR, useClass: PrismaDatabaseHealthIndicator },
  ],
})
export class HealthModule {}
