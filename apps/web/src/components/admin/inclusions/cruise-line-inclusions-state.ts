import {
  INCLUSION_DETAIL_MAX,
  type CruiseLineInclusion,
  type InclusionItem,
  type InclusionKind,
  type SaveCruiseLineInclusionsRequest,
} from '@atlas/shared';

export interface InclusionRowDraft {
  /** Clave local de la fila (React); no viaja a la API. */
  key: string;
  inclusionItemId: string;
  kind: InclusionKind;
  detail: string;
}

export type InclusionRowsIssue = 'pick' | 'duplicated' | 'detailTooLong';

let nextKey = 0;
const newKey = () => `row-${(nextKey += 1)}`;

export const toInclusionRows = (rows: readonly CruiseLineInclusion[]): InclusionRowDraft[] =>
  rows.map((row) => ({
    key: newKey(),
    inclusionItemId: row.item.id,
    kind: row.kind,
    detail: row.detail ?? '',
  }));

export const emptyInclusionRow = (): InclusionRowDraft => ({
  key: newKey(),
  inclusionItemId: '',
  kind: 'INCLUDED',
  detail: '',
});

/** Al elegir el ítem, el tipo toma el que sugiere; si sugiere "Ambos", se deja el que estaba. */
export const kindFor = (item: InclusionItem | undefined, current: InclusionKind): InclusionKind => {
  if (item?.suggestedType === 'INCLUDED' || item?.suggestedType === 'EXCLUDED') {
    return item.suggestedType;
  }
  return current;
};

/** Las mismas reglas que la API: cada fila con su ítem, sin repetidos y detalle acotado. */
export const validateInclusionRows = (
  rows: readonly InclusionRowDraft[],
): InclusionRowsIssue | null => {
  if (rows.some((row) => !row.inclusionItemId)) return 'pick';
  if (new Set(rows.map((row) => row.inclusionItemId)).size !== rows.length) return 'duplicated';
  if (rows.some((row) => row.detail.trim().length > INCLUSION_DETAIL_MAX)) return 'detailTooLong';
  return null;
};

export const toInclusionRowsRequest = (
  rows: readonly InclusionRowDraft[],
): SaveCruiseLineInclusionsRequest => ({
  items: rows.map((row) => ({
    inclusionItemId: row.inclusionItemId,
    kind: row.kind,
    detail: row.detail.trim() || null,
  })),
});

/**
 * Opciones del selector: los ítems activos más los inactivos que la naviera ya tiene (la API los
 * deja conservar, pero no agregar de nuevo).
 */
export const inclusionOptions = (
  active: readonly InclusionItem[],
  current: readonly CruiseLineInclusion[],
): InclusionItem[] => {
  const byId = new Map(active.map((item) => [item.id, item]));
  for (const row of current) if (!byId.has(row.item.id)) byId.set(row.item.id, row.item);
  return [...byId.values()].sort((a, b) => a.label.localeCompare(b.label, 'es'));
};
