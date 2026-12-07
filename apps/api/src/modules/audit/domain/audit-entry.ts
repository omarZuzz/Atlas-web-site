/** Valor serializable a JSON para los campos antes/después de la bitácora. */
export type AuditData = { [key: string]: string | number | boolean | null | undefined };

/**
 * Un registro de la bitácora (HU-SEG-03). Nunca debe contener contraseñas, tokens ni códigos 2FA.
 */
export interface AuditEntry {
  /** Usuario que hizo la acción; null si no se identificó (p. ej. login fallido). */
  userId: string | null;
  /** Verbo de la acción con formato `entidad.accion`, p. ej. `auth.login`. */
  action: string;
  entity: string;
  entityId?: string | null;
  before?: AuditData | null;
  after?: AuditData | null;
  ip?: string | null;
  userAgent?: string | null;
}

export interface AuditRepository {
  save(entry: AuditEntry): Promise<void>;
}

export const AUDIT_REPOSITORY = Symbol('AUDIT_REPOSITORY');
