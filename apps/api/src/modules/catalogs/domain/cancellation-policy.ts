import type { CancellationTierInput } from '@atlas/shared';

/** Plantilla de política de cancelación de una naviera (HU-CRU-01, usada por HU-CRU-22). */
export interface CancellationPolicyRecord {
  id: string;
  cruiseLineId: string;
  name: string;
  minNights: number | null;
  maxNights: number | null;
  isActive: boolean;
  /** De más días a menos. */
  tiers: CancellationTierInput[];
  updatedAt: Date;
}

export interface CancellationPolicyData {
  name: string;
  minNights: number | null;
  maxNights: number | null;
  isActive: boolean;
  tiers: CancellationTierInput[];
}

export interface CancellationPolicyRepository {
  listByCruiseLine(cruiseLineId: string): Promise<CancellationPolicyRecord[]>;
  findById(id: string): Promise<CancellationPolicyRecord | null>;
  /** Guarda la política con sus tramos en una transacción. */
  create(cruiseLineId: string, data: CancellationPolicyData): Promise<CancellationPolicyRecord>;
  /** Reemplaza los tramos en la misma transacción. */
  update(id: string, data: CancellationPolicyData): Promise<CancellationPolicyRecord>;
  delete(id: string): Promise<void>;
}

export const CANCELLATION_POLICY_REPOSITORY = Symbol('CANCELLATION_POLICY_REPOSITORY');
