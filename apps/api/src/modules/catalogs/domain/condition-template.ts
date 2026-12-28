/** HU-CRU-08 · D-44: la única plantilla general de condiciones (`cruise_line_id` vacío). */
export interface ConditionTemplateRecord {
  id: string;
  body: string;
  updatedAt: Date;
}

export interface ConditionTemplateRepository {
  findGeneral(): Promise<ConditionTemplateRecord | null>;
  /** Crea la plantilla general si no existe; si existe, cambia su texto. */
  saveGeneral(body: string): Promise<ConditionTemplateRecord>;
}

export const CONDITION_TEMPLATE_REPOSITORY = Symbol('CONDITION_TEMPLATE_REPOSITORY');
