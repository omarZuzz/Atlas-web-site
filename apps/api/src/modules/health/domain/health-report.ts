export type ComponentStatus = 'ok' | 'error';

/** Resultado de una verificación de salud. Entidad de dominio pura (sin NestJS ni Prisma). */
export class HealthReport {
  /** El proceso respondió: la app está viva aunque la base falle. */
  readonly status = 'ok' as const;

  constructor(
    readonly db: ComponentStatus,
    readonly version: string,
    readonly checkedAt: Date,
  ) {}

  get isHealthy(): boolean {
    return this.db === 'ok';
  }
}
