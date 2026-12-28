import {
  CONDITIONS_BODY_MAX,
  EXTRA_DESCRIPTION_MAX,
  EXTRA_NAME_MAX,
  HIGHLIGHT_CAROUSEL_MIN,
  INCLUSION_DETAIL_MAX,
  PACKAGE_EXTRAS_MAX,
  PACKAGE_HIGHLIGHTS_MAX,
  USD_AMOUNT_PATTERN,
  conditionsDifferFromTemplate,
  validateCancellationTiers,
  type CancellationTierInput,
  type CancellationTierIssue,
  type HighlightCard,
  type InclusionKind,
  type PackageCruiseLineDefaults,
  type PackageDetail,
  type PenaltyType,
  type SavePackageHighlightsRequest,
  type SavePackageInclusionsRequest,
  type SavePackageTermsRequest,
} from '@atlas/shared';

let seq = 0;
const newKey = () => `content-${++seq}`;
const orNull = (text: string): string | null => text.trim() || null;

// ─── Paso 5 · Incluye / No incluye (HU-CRU-19) ───

export interface InclusionRow {
  key: string;
  itemId: string;
  label: string;
  kind: InclusionKind;
  detail: string;
}

export const toInclusionRows = (detail: PackageDetail): InclusionRow[] =>
  detail.inclusions.map((row) => ({
    key: newKey(),
    itemId: row.itemId,
    label: row.label,
    kind: row.kind,
    detail: row.detail ?? '',
  }));

/**
 * Criterio 1: marcar un ítem en una columna lo saca de la otra (pasa al final de la nueva);
 * `kind = null` lo desmarca.
 */
export const markInclusion = (
  rows: readonly InclusionRow[],
  item: { id: string; label: string },
  kind: InclusionKind | null,
): InclusionRow[] => {
  const current = rows.find((row) => row.itemId === item.id);
  const others = rows.filter((row) => row.itemId !== item.id);
  if (kind === null) return others;
  if (current?.kind === kind) return [...rows];
  return [
    ...others,
    current
      ? { ...current, kind }
      : { key: newKey(), itemId: item.id, label: item.label, kind, detail: '' },
  ];
};

/** Criterio 3: agrega los ítems habituales de la naviera sin tocar los ya marcados. */
export const mergeCruiseLineInclusions = (
  rows: readonly InclusionRow[],
  defaults: PackageCruiseLineDefaults['inclusions'],
): { rows: InclusionRow[]; added: number } => {
  const marked = new Set(rows.map((row) => row.itemId));
  const added = defaults
    .filter((row) => !marked.has(row.itemId))
    .map((row) => ({
      key: newKey(),
      itemId: row.itemId,
      label: row.label,
      kind: row.kind,
      detail: row.detail ?? '',
    }));
  return { rows: [...rows, ...added], added: added.length };
};

/** Mueve un ítem dentro de su columna (↑/↓ o arrastre). */
export const moveInclusion = (
  rows: readonly InclusionRow[],
  kind: InclusionKind,
  from: number,
  to: number,
): InclusionRow[] => {
  const column = rows.filter((row) => row.kind === kind);
  if (from === to || from < 0 || to < 0 || from >= column.length || to >= column.length) {
    return [...rows];
  }
  const next = [...column];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved as InclusionRow);
  return [...rows.filter((row) => row.kind !== kind), ...next];
};

export const inclusionColumn = (rows: readonly InclusionRow[], kind: InclusionKind) =>
  rows.filter((row) => row.kind === kind);

export const inclusionDetailTooLong = (rows: readonly InclusionRow[]): boolean =>
  rows.some((row) => row.detail.trim().length > INCLUSION_DETAIL_MAX);

export const toInclusionsRequest = (
  rows: readonly InclusionRow[],
  updatedAt: string,
): SavePackageInclusionsRequest => ({
  updatedAt,
  items: (['INCLUDED', 'EXCLUDED'] as const).flatMap((kind) =>
    inclusionColumn(rows, kind).map((row) => ({
      inclusionItemId: row.itemId,
      kind,
      detail: orNull(row.detail),
    })),
  ),
});

export const sameInclusions = (a: readonly InclusionRow[], b: readonly InclusionRow[]) =>
  JSON.stringify(toInclusionsRequest(a, '')) === JSON.stringify(toInclusionsRequest(b, ''));

// ─── Paso 6 · Lo mejor del viaje (HU-CRU-20) ───

export type HighlightsNotice = 'tooMany' | 'noCarousel' | null;

/** Más de 10 no se guarda; con 1 o 2, la ficha no muestra el carrusel (solo aviso). */
export const highlightsNotice = (cards: readonly HighlightCard[]): HighlightsNotice =>
  cards.length > PACKAGE_HIGHLIGHTS_MAX
    ? 'tooMany'
    : cards.length > 0 && cards.length < HIGHLIGHT_CAROUSEL_MIN
      ? 'noCarousel'
      : null;

export const toHighlightsRequest = (
  cards: readonly HighlightCard[],
  updatedAt: string,
): SavePackageHighlightsRequest => ({ updatedAt, cardIds: cards.map((card) => card.id) });

export const sameHighlights = (a: readonly HighlightCard[], b: readonly HighlightCard[]) =>
  a.length === b.length && a.every((card, index) => card.id === b[index]?.id);

// ─── Paso 7 · Condiciones, cancelación, propinas y adicionales (HU-CRU-21 a HU-CRU-23) ───

export interface TierRow {
  key: string;
  daysBeforeMin: string;
  daysBeforeMax: string;
  penaltyType: PenaltyType;
  penaltyValue: string;
}

export interface ExtraRow {
  key: string;
  name: string;
  description: string;
  priceUsd: string;
  variantId: string;
}

export interface TermsDraft {
  conditionsBody: string;
  tiers: TierRow[];
  tipsIncluded: boolean;
  tipsPrepaid: string;
  tipsOnboard: string;
  extras: ExtraRow[];
}

export type ExtraIssue = 'name' | 'description' | 'price';
export interface TermsErrors {
  conditions: boolean;
  /** Fila con números mal escritos (1-based), o el problema de la política. */
  tierNumbers: number[];
  tiers: CancellationTierIssue[];
  tips: boolean;
  extras: Record<string, ExtraIssue[]>;
  tooManyExtras: boolean;
}

export const toTierRows = (tiers: readonly CancellationTierInput[]): TierRow[] =>
  tiers.map((tier) => ({
    key: newKey(),
    daysBeforeMin: String(tier.daysBeforeMin),
    daysBeforeMax: tier.daysBeforeMax === null ? '' : String(tier.daysBeforeMax),
    penaltyType: tier.penaltyType,
    penaltyValue: tier.penaltyValue,
  }));

export const emptyTier = (): TierRow => ({
  key: newKey(),
  daysBeforeMin: '',
  daysBeforeMax: '',
  penaltyType: 'PERCENT_OF_TOTAL',
  penaltyValue: '',
});

export const emptyExtra = (): ExtraRow => ({
  key: newKey(),
  name: '',
  description: '',
  priceUsd: '',
  variantId: '',
});

export const toTermsDraft = (detail: PackageDetail): TermsDraft => ({
  conditionsBody: detail.conditionsBody ?? '',
  tiers: toTierRows(detail.cancellationTiers),
  tipsIncluded: detail.tips.included,
  tipsPrepaid: detail.tips.prepaidPerNightUsd ?? '',
  tipsOnboard: detail.tips.onboardPerNightUsd ?? '',
  extras: detail.extras.map((extra) => ({
    key: newKey(),
    name: extra.name,
    description: extra.description ?? '',
    priceUsd: extra.priceUsd ?? '',
    variantId: extra.variantId ?? '',
  })),
});

const integer = (text: string): number | null =>
  /^\d{1,5}$/.test(text.trim()) ? Number(text.trim()) : null;

/** Los tramos escritos, o `null` si alguna fila tiene números mal escritos. */
const parseTiers = (rows: readonly TierRow[]): CancellationTierInput[] | null => {
  const tiers = rows.map((row) => ({
    daysBeforeMin: integer(row.daysBeforeMin),
    daysBeforeMax: row.daysBeforeMax.trim() ? integer(row.daysBeforeMax) : null,
    penaltyType: row.penaltyType,
    penaltyValue: row.penaltyValue.trim(),
  }));
  return tiers.every(
    (tier, index) =>
      tier.daysBeforeMin !== null &&
      (tier.daysBeforeMax !== null || !rows[index]?.daysBeforeMax.trim()) &&
      USD_AMOUNT_PATTERN.test(tier.penaltyValue),
  )
    ? (tiers as CancellationTierInput[])
    : null;
};

const amountOk = (text: string) => !text.trim() || USD_AMOUNT_PATTERN.test(text.trim());

/** Las mismas reglas que la API (D-34 para los tramos; sin tramos se permite en borrador). */
export const validateTerms = (draft: TermsDraft): TermsErrors => {
  const tierNumbers = draft.tiers.flatMap((row, index) => {
    const ok =
      integer(row.daysBeforeMin) !== null &&
      (!row.daysBeforeMax.trim() || integer(row.daysBeforeMax) !== null) &&
      USD_AMOUNT_PATTERN.test(row.penaltyValue.trim());
    return ok ? [] : [index + 1];
  });
  const tiers = parseTiers(draft.tiers);
  const extras: Record<string, ExtraIssue[]> = {};
  for (const extra of draft.extras) {
    const issues: ExtraIssue[] = [];
    const name = extra.name.trim();
    if (!name || name.length > EXTRA_NAME_MAX) issues.push('name');
    if (extra.description.trim().length > EXTRA_DESCRIPTION_MAX) issues.push('description');
    if (!amountOk(extra.priceUsd)) issues.push('price');
    if (issues.length > 0) extras[extra.key] = issues;
  }
  return {
    conditions: draft.conditionsBody.trim().length > CONDITIONS_BODY_MAX,
    tierNumbers,
    tiers: tiers && tiers.length > 0 ? validateCancellationTiers(tiers) : [],
    tips: !draft.tipsIncluded && (!amountOk(draft.tipsPrepaid) || !amountOk(draft.tipsOnboard)),
    extras,
    tooManyExtras: draft.extras.length > PACKAGE_EXTRAS_MAX,
  };
};

export const hasTermsErrors = (errors: TermsErrors): boolean =>
  errors.conditions ||
  errors.tierNumbers.length > 0 ||
  errors.tiers.length > 0 ||
  errors.tips ||
  errors.tooManyExtras ||
  Object.keys(errors.extras).length > 0;

export const toTermsRequest = (draft: TermsDraft, updatedAt: string): SavePackageTermsRequest => ({
  updatedAt,
  conditionsBody: orNull(draft.conditionsBody),
  cancellationTiers: parseTiers(draft.tiers) ?? [],
  tipsIncluded: draft.tipsIncluded,
  tipsPrepaidPerNightUsd: orNull(draft.tipsPrepaid),
  tipsOnboardPerNightUsd: orNull(draft.tipsOnboard),
  extras: draft.extras.map((extra) => ({
    name: extra.name.trim(),
    description: orNull(extra.description),
    priceUsd: orNull(extra.priceUsd),
    variantId: extra.variantId || null,
  })),
});

export const sameTerms = (a: TermsDraft, b: TermsDraft): boolean =>
  JSON.stringify(toTermsRequest(a, '')) === JSON.stringify(toTermsRequest(b, '')) &&
  JSON.stringify(a.tiers.map(({ key: _key, ...row }) => row)) ===
    JSON.stringify(b.tiers.map(({ key: _key, ...row }) => row));

/** HU-CRU-21 · criterio 2: el texto difiere de la plantilla general actual. */
export const conditionsModified = (draft: TermsDraft, template: string | null): boolean =>
  template !== null && conditionsDifferFromTemplate(draft.conditionsBody, template);
