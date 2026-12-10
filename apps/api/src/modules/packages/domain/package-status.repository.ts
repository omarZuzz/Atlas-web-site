import type { PackageExpiredReason, PackageStatus } from './package-status.js';

/** Lo mínimo del paquete que necesita una transición de estado. */
export interface PackageStatusSnapshot {
  id: string;
  slug: string;
  status: PackageStatus;
  saleDeadlineAt: Date | null;
}

/** Cambio a guardar: actualiza `packages` y agrega una fila en `package_status_changes`. */
export interface PackageStatusTransition {
  packageId: string;
  from: PackageStatus;
  to: PackageStatus;
  triggeredBy: 'USER' | 'SYSTEM';
  userId: string | null;
  reason: string | null;
  at: Date;
  /** Columnas de `packages` que cambian con el estado. `undefined` = no se tocan. */
  fields: {
    publishedAt?: Date | null;
    expiredAt?: Date | null;
    expiredReason?: PackageExpiredReason | null;
    trashedAt?: Date | null;
    updatedById?: string | null;
  };
}

export interface PackageStatusRepository {
  findForTransition(packageId: string): Promise<PackageStatusSnapshot | null>;
  /**
   * Guarda el cambio en una sola transacción, solo si el paquete sigue en `from`.
   * Devuelve false si otro proceso ya lo cambió (conflicto).
   */
  applyTransition(transition: PackageStatusTransition): Promise<boolean>;
}

export const PACKAGE_STATUS_REPOSITORY = Symbol('PACKAGE_STATUS_REPOSITORY');
