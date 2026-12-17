/** Paso del formulario (1 a 8) donde se corrige cada faltante para publicar. */
export const PACKAGE_PUBLISH_ISSUE_STEPS = {
  SUMMARY_MISSING: 1,
  DESCRIPTION_MISSING: 1,
  NO_SELLABLE_DEPARTURE: 2,
  ITINERARY_MISSING: 3,
  ITINERARY_NOT_PORT_TO_PORT: 3,
  CANCELLATION_INVALID: 7,
  DEADLINE_MISSING: 8,
  DEADLINE_PAST: 8,
  DEADLINE_AFTER_LAST_DEPARTURE: 8,
} as const;

/**
 * Lo que falta para publicar (D-63). No se exigen ítems en "Incluye" (D-60), vuelos (D-56),
 * tarjetas "Lo mejor del viaje" ni política de cancelación (D-89); si la hay, debe ser válida.
 */
export type PackagePublishIssueCode = keyof typeof PACKAGE_PUBLISH_ISSUE_STEPS;
export const PACKAGE_PUBLISH_ISSUE_CODES = Object.keys(
  PACKAGE_PUBLISH_ISSUE_STEPS,
) as PackagePublishIssueCode[];
