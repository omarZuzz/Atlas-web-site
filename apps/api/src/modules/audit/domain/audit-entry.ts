/**
 * Valor serializable a JSON para los campos antes/después de la bitácora (D-09): admite listas y
 * objetos anidados (tarifas, salidas…). Las fechas se guardan en ISO (UTC). Los montos `Decimal`
 * se pasan como texto (`'799.00'`) para no perder precisión.
 */
export type AuditValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | Date
  | AuditValue[]
  | { [key: string]: AuditValue };

export type AuditData = { [key: string]: AuditValue };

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

/** Un registro ya guardado, tal como se lee de la bitácora. */
export interface AuditRecord {
  id: string;
  userId: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  before: AuditData | null;
  after: AuditData | null;
  ip: string | null;
  userAgent: string | null;
  createdAt: Date;
}

export interface AuditPage {
  items: AuditRecord[];
  totalItems: number;
}

export interface AuditRepository {
  save(entry: AuditEntry): Promise<void>;
  /** Registros de una entidad, del más reciente al más antiguo. */
  findByEntity(
    entity: string,
    entityId: string,
    page: { skip: number; take: number },
  ): Promise<AuditPage>;
}

export const AUDIT_REPOSITORY = Symbol('AUDIT_REPOSITORY');
