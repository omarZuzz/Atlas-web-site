/**
 * HU-CRU-54 · Importar cruceros desde Excel. Cada paso se valida con las mismas reglas de entrada
 * (DTO) que el formulario antes de llamar a su caso de uso; este puerto lo hace sin que
 * `application/` dependa de `interface/`.
 */
export type ImportStepName =
  | 'create'
  | 'general'
  | 'departures'
  | 'fares'
  | 'itinerary'
  | 'travel'
  | 'inclusions'
  | 'terms'
  | 'schedule';

export interface ImportRequestValidator {
  /** Mensajes de lo que el DTO del paso rechazaría; vacío = válido. */
  problems(step: ImportStepName, body: object): Promise<string[]>;
}

export const IMPORT_REQUEST_VALIDATOR = Symbol('IMPORT_REQUEST_VALIDATOR');
