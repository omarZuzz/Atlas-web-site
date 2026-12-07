import type { DatabaseHealthIndicator } from '../domain/database-health-indicator.js';
import { CheckHealthUseCase } from './check-health.use-case.js';

const indicator = (reachable: boolean): DatabaseHealthIndicator => ({
  isReachable: jest.fn().mockResolvedValue(reachable),
});

describe('CheckHealthUseCase', () => {
  it('informa db "ok" cuando la base responde', async () => {
    const report = await new CheckHealthUseCase(indicator(true), '1.2.3').execute();
    expect(report.status).toBe('ok');
    expect(report.db).toBe('ok');
    expect(report.version).toBe('1.2.3');
    expect(report.isHealthy).toBe(true);
  });

  it('informa db "error" cuando la base no responde, sin lanzar excepción', async () => {
    const report = await new CheckHealthUseCase(indicator(false), '1.2.3').execute();
    expect(report.status).toBe('ok');
    expect(report.db).toBe('error');
    expect(report.isHealthy).toBe(false);
  });
});
