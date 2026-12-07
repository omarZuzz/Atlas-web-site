import { Inject, Injectable } from '@nestjs/common';
import { APP_VERSION } from '../../../shared/app-info/app-info.js';
import {
  DATABASE_HEALTH_INDICATOR,
  type DatabaseHealthIndicator,
} from '../domain/database-health-indicator.js';
import { HealthReport } from '../domain/health-report.js';

/** Caso de uso: verificar el estado de la API y de sus dependencias. */
@Injectable()
export class CheckHealthUseCase {
  constructor(
    @Inject(DATABASE_HEALTH_INDICATOR) private readonly database: DatabaseHealthIndicator,
    @Inject(APP_VERSION) private readonly version: string,
  ) {}

  async execute(): Promise<HealthReport> {
    const dbReachable = await this.database.isReachable();
    return new HealthReport(dbReachable ? 'ok' : 'error', this.version, new Date());
  }
}
