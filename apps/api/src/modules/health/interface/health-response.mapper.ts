import type { HealthReport } from '../domain/health-report.js';
import type { HealthResponseDto } from './health-response.dto.js';

/** Traduce la entidad de dominio al contrato HTTP. */
export const toHealthResponse = (report: HealthReport): HealthResponseDto => ({
  status: report.status,
  db: report.db,
  version: report.version,
  timestamp: report.checkedAt.toISOString(),
});
