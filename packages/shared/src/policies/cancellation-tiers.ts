/**
 * Tramos de una política de cancelación (HU-CRU-01 y HU-CRU-22), en días antes del zarpe.
 * Función pura: la usan las plantillas de la naviera y la política de cada paquete.
 */
export const PENALTY_TYPES = ['FIXED_USD_PER_PASSENGER', 'PERCENT_OF_TOTAL'] as const;
export type PenaltyType = (typeof PENALTY_TYPES)[number];

export interface CancellationTierInput {
  daysBeforeMin: number;
  /** `null` = "o más". */
  daysBeforeMax: number | null;
  penaltyType: PenaltyType;
  /** Texto decimal (`'50'`, `'25.5'`). */
  penaltyValue: string;
}

export type CancellationTierIssue =
  | { code: 'empty' }
  | { code: 'invalidRange'; position: number }
  | { code: 'percentOver'; position: number }
  | { code: 'startNotZero'; firstDay: number }
  | { code: 'gap'; from: number; to: number }
  | { code: 'overlap'; first: CancellationTierInput; second: CancellationTierInput }
  | { code: 'lastNotOpen'; last: CancellationTierInput };

/** `'30 a 59 días'` · `'60 días o más'` */
export const formatTierRange = (
  tier: Pick<CancellationTierInput, 'daysBeforeMin' | 'daysBeforeMax'>,
) =>
  tier.daysBeforeMax === null
    ? `${tier.daysBeforeMin} días o más`
    : `${tier.daysBeforeMin} a ${tier.daysBeforeMax} días`;

const sortTiers = (tiers: readonly CancellationTierInput[]) =>
  [...tiers].sort(
    (a, b) =>
      a.daysBeforeMin - b.daysBeforeMin ||
      (a.daysBeforeMax ?? Number.POSITIVE_INFINITY) - (b.daysBeforeMax ?? Number.POSITIVE_INFINITY),
  );

/**
 * Reglas (D-34): al menos un tramo; "Hasta" ≥ "Desde"; % ≤ 100; el primero empieza en el día 0;
 * sin huecos ni solapes; el último queda abierto ("o más"). Devuelve todos los problemas.
 */
export const validateCancellationTiers = (
  tiers: readonly CancellationTierInput[],
): CancellationTierIssue[] => {
  if (tiers.length === 0) return [{ code: 'empty' }];
  const issues: CancellationTierIssue[] = [];
  tiers.forEach((tier, index) => {
    if (tier.daysBeforeMax !== null && tier.daysBeforeMax < tier.daysBeforeMin) {
      issues.push({ code: 'invalidRange', position: index + 1 });
    }
    if (tier.penaltyType === 'PERCENT_OF_TOTAL' && Number(tier.penaltyValue) > 100) {
      issues.push({ code: 'percentOver', position: index + 1 });
    }
  });
  if (issues.length > 0) return issues;

  const sorted = sortTiers(tiers);
  const first = sorted[0] as CancellationTierInput;
  if (first.daysBeforeMin > 0) issues.push({ code: 'startNotZero', firstDay: first.daysBeforeMin });

  for (let i = 1; i < sorted.length; i += 1) {
    const previous = sorted[i - 1] as CancellationTierInput;
    const current = sorted[i] as CancellationTierInput;
    const previousEnd = previous.daysBeforeMax ?? Number.POSITIVE_INFINITY;
    if (current.daysBeforeMin <= previousEnd) {
      issues.push({ code: 'overlap', first: previous, second: current });
    } else if (current.daysBeforeMin > previousEnd + 1) {
      issues.push({ code: 'gap', from: previousEnd + 1, to: current.daysBeforeMin - 1 });
    }
  }

  const last = sorted[sorted.length - 1] as CancellationTierInput;
  if (last.daysBeforeMax !== null) issues.push({ code: 'lastNotOpen', last });
  return issues;
};

/** Mensaje en español con la cifra concreta. */
export const describeTierIssue = (issue: CancellationTierIssue): string => {
  switch (issue.code) {
    case 'empty':
      return 'Agrega al menos un tramo.';
    case 'invalidRange':
      return `En el tramo ${issue.position}, "Hasta" debe ser mayor o igual que "Desde".`;
    case 'percentOver':
      return `En el tramo ${issue.position}, el porcentaje no puede superar 100.`;
    case 'startNotZero':
      return `Falta cubrir del día 0 al ${issue.firstDay - 1}: el primer tramo debe empezar en el día 0.`;
    case 'gap':
      return issue.from === issue.to
        ? `Hay un hueco: falta el día ${issue.from}.`
        : `Hay un hueco: faltan los días ${issue.from} a ${issue.to}.`;
    case 'overlap':
      return `Los tramos ${formatTierRange(issue.first)} y ${formatTierRange(issue.second)} se solapan.`;
    case 'lastNotOpen':
      return `El último tramo (${formatTierRange(issue.last)}) debe quedar abierto: deja "Hasta" vacío para cubrir "o más".`;
  }
};

/** Rango de noches de una política (`null` = sin límite). */
export interface NightRange {
  minNights: number | null;
  maxNights: number | null;
}

/** `'1 a 14 noches'` · `'15 noches o más'` · `'hasta 14 noches'` · `'cualquier duración'` */
export const formatNightRange = ({ minNights, maxNights }: NightRange): string => {
  if (minNights !== null && maxNights !== null) return `${minNights} a ${maxNights} noches`;
  if (minNights !== null) return `${minNights} noches o más`;
  if (maxNights !== null) return `hasta ${maxNights} noches`;
  return 'cualquier duración';
};

/** Dos rangos de noches se solapan (D-34: las políticas de una naviera no se solapan). */
export const nightRangesOverlap = (a: NightRange, b: NightRange): boolean =>
  (a.minNights ?? 0) <= (b.maxNights ?? Number.POSITIVE_INFINITY) &&
  (b.minNights ?? 0) <= (a.maxNights ?? Number.POSITIVE_INFINITY);
