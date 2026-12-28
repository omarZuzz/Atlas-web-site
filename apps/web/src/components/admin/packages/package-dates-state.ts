import {
  DUPLICATE_DEPARTURE_DAYS,
  FARE_OCCUPANCY,
  USD_AMOUNT_PATTERN,
  addDays,
  centsToUsd,
  defaultReturnDate,
  endOfBusinessDay,
  fareKey,
  isBusinessDate,
  toBusinessDate,
  usdToCents,
  type DepartureImportRow,
  type DepartureStatus,
  type PackageDateMode,
  type PackageDetail,
  type SavePackageDeparturesRequest,
  type SavePackageFaresRequest,
} from '@atlas/shared';

let seq = 0;
/** Clave estable de cada fila nueva para React. */
const newKey = () => `nueva-${(seq += 1)}`;

// ─── Salidas (HU-CRU-11 y HU-CRU-12) ───

export interface DepartureRow {
  key: string;
  id: string | null;
  departureDate: string;
  returnDate: string;
  priceFromUsd: string;
  taxesUsd: string;
  capacity: string;
  status: DepartureStatus;
  /** Día de cierre de venta `AAAA-MM-DD` (hasta el final de ese día en Santiago), o vacío. */
  saleClosesOn: string;
  /** Con tarifas, el precio "desde" lo calcula la API y no se edita (HU-CRU-12). */
  hasFares: boolean;
}

export interface DeparturesDraft {
  dateMode: PackageDateMode;
  faresByDeparture: boolean;
  rows: DepartureRow[];
}

export const toDeparturesDraft = (detail: PackageDetail): DeparturesDraft => ({
  dateMode: detail.dateMode,
  faresByDeparture: detail.faresByDeparture,
  rows: detail.departures.map((row) => ({
    key: row.id,
    id: row.id,
    departureDate: row.departureDate,
    returnDate: row.returnDate,
    priceFromUsd: row.priceFromUsd ?? '',
    taxesUsd: row.taxesUsd ?? '',
    capacity: row.capacity === null ? '' : String(row.capacity),
    status: row.status,
    saleClosesOn: row.saleClosesAt ? toBusinessDate(new Date(row.saleClosesAt)) : '',
    hasFares: row.hasFares,
  })),
});

const emptyRow = (departureDate: string, nights: number): DepartureRow => ({
  key: newKey(),
  id: null,
  departureDate,
  returnDate: departureDate ? defaultReturnDate(departureDate, nights) : '',
  priceFromUsd: '',
  taxesUsd: '',
  capacity: '',
  status: 'ACTIVE',
  saleClosesOn: '',
  hasFares: false,
});

/** "Agregar salida": fila vacía lista para editar (criterio 1). */
export const newDeparture = (): DepartureRow => emptyRow('', 0);

/** "Duplicar salida": la misma fila una semana después, como salida nueva (criterio 1). */
export const duplicateDeparture = (row: DepartureRow, nights: number): DepartureRow => {
  const date = isBusinessDate(row.departureDate)
    ? addDays(row.departureDate, DUPLICATE_DEPARTURE_DAYS)
    : '';
  return {
    ...row,
    key: newKey(),
    id: null,
    departureDate: date,
    returnDate: date ? defaultReturnDate(date, nights) : '',
    status: 'ACTIVE',
    saleClosesOn: '',
    hasFares: false,
  };
};

/** Al cambiar el zarpe, el regreso sigue a zarpe + noches (editable después). */
export const withDepartureDate = (
  row: DepartureRow,
  departureDate: string,
  nights: number,
): DepartureRow => ({
  ...row,
  departureDate,
  returnDate: isBusinessDate(departureDate)
    ? defaultReturnDate(departureDate, nights)
    : row.returnDate,
});

/** Filas válidas de la importación, agregadas como salidas nuevas. */
export const fromImport = (rows: readonly DepartureImportRow[], nights: number): DepartureRow[] =>
  rows
    .filter((row) => row.errors.length === 0 && row.departureDate)
    .map((row) => ({
      ...emptyRow(row.departureDate!, nights),
      priceFromUsd: row.priceFromUsd ?? '',
    }));

/** HU-CRU-11 · criterio 2: con fecha única queda solo la primera salida activa (o la primera). */
export const firstDepartureToKeep = (rows: readonly DepartureRow[]): DepartureRow | null => {
  const sorted = [...rows].sort((a, b) => a.departureDate.localeCompare(b.departureDate));
  return sorted.find((row) => row.status === 'ACTIVE') ?? sorted[0] ?? null;
};

export type DepartureIssue =
  | 'dateRequired'
  | 'past'
  | 'duplicate'
  | 'returnBefore'
  | 'price'
  | 'taxes'
  | 'capacity'
  | 'saleCloses';

export interface DeparturesErrors {
  single?: boolean;
  rows: Record<string, DepartureIssue[]>;
}

const optionalUsd = (text: string) => !text.trim() || USD_AMOUNT_PATTERN.test(text.trim());

/** Las mismas reglas que la API, para avisar antes de enviar. */
export const validateDepartures = (
  draft: DeparturesDraft,
  saved: readonly { id: string; departureDate: string }[],
  today: string,
): DeparturesErrors => {
  const errors: DeparturesErrors = { rows: {} };
  if (draft.dateMode === 'SINGLE' && draft.rows.length > 1) errors.single = true;
  const savedDates = new Map(saved.map((row) => [row.id, row.departureDate]));
  const seen = new Set<string>();
  for (const row of draft.rows) {
    const issues: DepartureIssue[] = [];
    if (!isBusinessDate(row.departureDate)) issues.push('dateRequired');
    else {
      const unchanged = row.id !== null && savedDates.get(row.id) === row.departureDate;
      if (row.departureDate <= today && !unchanged) issues.push('past');
      if (seen.has(row.departureDate)) issues.push('duplicate');
      seen.add(row.departureDate);
      if (!isBusinessDate(row.returnDate) || row.returnDate < row.departureDate) {
        issues.push('returnBefore');
      }
      if (row.saleClosesOn && row.saleClosesOn > row.departureDate) issues.push('saleCloses');
    }
    if (!row.hasFares && !optionalUsd(row.priceFromUsd)) issues.push('price');
    if (!optionalUsd(row.taxesUsd)) issues.push('taxes');
    if (row.capacity.trim() && !/^\d{1,5}$/.test(row.capacity.trim())) issues.push('capacity');
    if (issues.length > 0) errors.rows[row.key] = issues;
  }
  return errors;
};

export const hasDepartureErrors = (errors: DeparturesErrors): boolean =>
  Boolean(errors.single) || Object.keys(errors.rows).length > 0;

export const toDeparturesRequest = (
  draft: DeparturesDraft,
  updatedAt: string,
): SavePackageDeparturesRequest => ({
  updatedAt,
  dateMode: draft.dateMode,
  faresByDeparture: draft.dateMode === 'MULTIPLE' && draft.faresByDeparture,
  departures: draft.rows.map((row) => ({
    id: row.id,
    departureDate: row.departureDate,
    returnDate: row.returnDate,
    // Con tarifas lo calcula la API.
    priceFromUsd: row.hasFares ? null : row.priceFromUsd.trim() || null,
    taxesUsd: row.taxesUsd.trim() || null,
    capacity: row.capacity.trim() ? Number(row.capacity) : null,
    status: row.status,
    saleClosesAt: row.saleClosesOn ? endOfBusinessDay(row.saleClosesOn).toISOString() : null,
  })),
});

export const sameDepartures = (a: DeparturesDraft, b: DeparturesDraft): boolean =>
  JSON.stringify(toDeparturesRequest(a, '')) === JSON.stringify(toDeparturesRequest(b, ''));

// ─── Tarifas (HU-CRU-13) ───

export interface FareRow {
  key: string;
  cabinCategoryId: string;
  variantName: string;
  /** Vacía = todas las salidas. */
  departureId: string;
  isGuaranteed: boolean;
  occupancy: string;
  programPriceUsd: string;
  taxesUsd: string;
  previousPriceUsd: string;
}

export const toFareRows = (detail: PackageDetail): FareRow[] => {
  const variants = new Map(detail.fareVariants.map((variant) => [variant.id, variant.name]));
  return detail.fares.map((fare) => ({
    key: fare.id,
    cabinCategoryId: fare.cabinCategoryId,
    variantName: fare.variantId ? (variants.get(fare.variantId) ?? '') : '',
    departureId: fare.departureId ?? '',
    isGuaranteed: fare.isGuaranteed,
    occupancy: String(fare.occupancy),
    programPriceUsd: fare.programPriceUsd,
    taxesUsd: fare.taxesUsd,
    previousPriceUsd: fare.previousPriceUsd ?? '',
  }));
};

export const newFare = (departureId = ''): FareRow => ({
  key: newKey(),
  cabinCategoryId: '',
  variantName: '',
  departureId,
  isGuaranteed: true,
  occupancy: String(FARE_OCCUPANCY.default),
  programPriceUsd: '',
  taxesUsd: '0',
  previousPriceUsd: '',
});

/** Totales en vivo (criterio de HU-CRU-13): en centavos, sin redondeos de `number`. */
export const fareTotals = (
  row: FareRow,
): { perPerson: string; cabin: string; discountPct: number | null } | null => {
  const program = usdToCents(row.programPriceUsd);
  const taxes = usdToCents(row.taxesUsd);
  const occupancy = Number(row.occupancy);
  if (program === null || taxes === null || !Number.isInteger(occupancy)) return null;
  const perPerson = program + taxes;
  const previous = usdToCents(row.previousPriceUsd);
  return {
    perPerson: centsToUsd(perPerson),
    cabin: centsToUsd(perPerson * occupancy),
    discountPct:
      previous !== null && previous > program
        ? Math.round(((previous - program) / previous) * 100)
        : null,
  };
};

export type FareIssue = 'category' | 'departure' | 'program' | 'taxes' | 'previous' | 'duplicate';

export const validateFares = (
  rows: readonly FareRow[],
  faresByDeparture: boolean,
): Record<string, FareIssue[]> => {
  const errors: Record<string, FareIssue[]> = {};
  const seen = new Set<string>();
  for (const row of rows) {
    const issues: FareIssue[] = [];
    if (!row.cabinCategoryId) issues.push('category');
    if (faresByDeparture && !row.departureId) issues.push('departure');
    const program = usdToCents(row.programPriceUsd);
    if (program === null) issues.push('program');
    if (usdToCents(row.taxesUsd) === null) issues.push('taxes');
    if (row.previousPriceUsd.trim()) {
      const previous = usdToCents(row.previousPriceUsd);
      if (previous === null || (program !== null && previous <= program)) issues.push('previous');
    }
    const key = fareKey({
      cabinCategoryId: row.cabinCategoryId,
      variantName: row.variantName.trim() || null,
      departureId: row.departureId || null,
    });
    if (row.cabinCategoryId && seen.has(key)) issues.push('duplicate');
    seen.add(key);
    if (issues.length > 0) errors[row.key] = issues;
  }
  return errors;
};

export const toFaresRequest = (
  rows: readonly FareRow[],
  updatedAt: string,
): SavePackageFaresRequest => ({
  updatedAt,
  fares: rows.map((row) => ({
    cabinCategoryId: row.cabinCategoryId,
    variantName: row.variantName.trim() || null,
    departureId: row.departureId || null,
    isGuaranteed: row.isGuaranteed,
    occupancy: Number(row.occupancy),
    programPriceUsd: row.programPriceUsd.trim(),
    taxesUsd: row.taxesUsd.trim(),
    previousPriceUsd: row.previousPriceUsd.trim() || null,
  })),
});

export const sameFares = (a: readonly FareRow[], b: readonly FareRow[]): boolean =>
  JSON.stringify(toFaresRequest(a, '')) === JSON.stringify(toFaresRequest(b, ''));
