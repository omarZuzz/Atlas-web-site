import {
  describeTierIssue,
  validateCancellationTiers,
  PACKAGE_IMPORT_MAX_PACKAGES,
  type PenaltyType,
  PACKAGE_SLUG_MAX,
  SLUG_PATTERN,
  normalizeForSearch,
} from '@atlas/shared';
import {
  IMPORT_SHEETS,
  type ImportColumn,
  type ImportSheet,
  type ImportSheetKey,
} from '../domain/package-import-template.js';
import type { CellValue, SheetRows } from '../domain/spreadsheet.js';
import { parseCell, type ImportValue } from './package-import-cells.js';
import { PACKAGE_IMPORT_MESSAGES as M } from './package-messages.js';

export interface ImportRow {
  /** Número de fila en la hoja (la 1 es el encabezado). */
  row: number;
  values: Record<string, ImportValue>;
}

export type ChildSheetKey = Exclude<ImportSheetKey, 'cruises'>;

/** Un crucero de la hoja "Cruceros" con sus filas de las demás hojas. */
export interface ImportDraft {
  code: string;
  title: string;
  row: number;
  problems: string[];
  cruise: ImportRow;
  children: Record<ChildSheetKey, ImportRow[]>;
}

export interface ParsedImport {
  fileProblems: string[];
  drafts: ImportDraft[];
}

const CHILD_SHEETS: readonly ChildSheetKey[] = [
  'departures',
  'fares',
  'itinerary',
  'flights',
  'hotels',
  'transfers',
  'inclusions',
  'cancellation',
  'extras',
];

export const text = (row: ImportRow, key: string): string | null => {
  const value = row.values[key];
  return typeof value === 'string'
    ? value
    : value === null || value === undefined
      ? null
      : String(value);
};

export const integer = (row: ImportRow, key: string): number | null => {
  const value = row.values[key];
  return typeof value === 'number' ? value : null;
};

export const yesNo = (row: ImportRow, key: string): boolean | null => {
  const value = row.values[key];
  return typeof value === 'boolean' ? value : null;
};

const isBlank = (cell: CellValue | undefined): boolean =>
  cell === undefined || cell === null || (typeof cell === 'string' && cell.trim() === '');

const findSheet = (sheets: Map<string, SheetRows>, sheet: ImportSheet): SheetRows | null => {
  const key = normalizeForSearch(sheet.name);
  for (const [name, rows] of sheets) if (normalizeForSearch(name) === key) return rows;
  return null;
};

/** Filas de datos de una hoja, con sus celdas ya interpretadas y los problemas de cada una. */
const readSheet = (
  sheet: ImportSheet,
  rows: SheetRows,
  fileProblems: string[],
): { row: ImportRow; problems: string[] }[] | null => {
  const header = rows[0] ?? [];
  const positions = new Map<ImportColumn, number>();
  for (const column of sheet.columns) {
    const key = normalizeForSearch(column.header);
    const index = header.findIndex(
      (cell) => typeof cell === 'string' && normalizeForSearch(cell) === key,
    );
    if (index >= 0) positions.set(column, index);
    else if (column.required) fileProblems.push(M.missingColumn(sheet.name, column.header));
  }
  if (sheet.columns.some((column) => column.required && !positions.has(column))) return null;

  const result: { row: ImportRow; problems: string[] }[] = [];
  rows.slice(1).forEach((cells, index) => {
    if ([...positions.values()].every((position) => isBlank(cells[position]))) return;
    const rowNumber = index + 2;
    const values: Record<string, ImportValue> = {};
    const problems: string[] = [];
    for (const column of sheet.columns) {
      const position = positions.get(column);
      const parsed = parseCell(column, position === undefined ? null : (cells[position] ?? null));
      if (!parsed.ok) {
        problems.push(M.cell(sheet.name, rowNumber, column.header, parsed.problem));
        values[column.key] = null;
        continue;
      }
      values[column.key] = parsed.value;
      if (column.required && parsed.value === null) {
        problems.push(M.cell(sheet.name, rowNumber, column.header, M.requiredCell));
      }
    }
    result.push({ row: { row: rowNumber, values }, problems });
  });
  return result;
};

const sheetName = (key: ImportSheetKey): string =>
  IMPORT_SHEETS.find((sheet) => sheet.key === key)!.name;

const cents = (amount: string): number => Math.round(Number(amount) * 100);

/**
 * Reglas entre filas del mismo crucero y las de los pasos del formulario que no dependen de la
 * base, para que la revisión las muestre antes de crear (los casos de uso las vuelven a aplicar).
 */
const checkDraft = (draft: ImportDraft, today: string): void => {
  const { children, problems } = draft;
  const at = (key: ChildSheetKey, row: number) => M.at(sheetName(key), row);

  if (!SLUG_PATTERN.test(draft.code) || draft.code.length > PACKAGE_SLUG_MAX) {
    problems.push(M.codeInvalid(draft.code, PACKAGE_SLUG_MAX));
  }

  const departureDates = new Map<string, number>();
  for (const row of children.departures) {
    const date = text(row, 'departureDate');
    const back = text(row, 'returnDate');
    if (!date) continue;
    const first = departureDates.get(date);
    if (first) problems.push(`${at('departures', row.row)}: ${M.departureRepeated(date, first)}`);
    else departureDates.set(date, row.row);
    if (back && back < date) {
      problems.push(`${at('departures', row.row)}: ${M.returnBeforeDeparture}`);
    }
    if (date <= today) problems.push(`${at('departures', row.row)}: ${M.departurePast(date)}`);
    const closes = text(row, 'saleClosesAt');
    if (closes && closes.slice(0, 10) > date) {
      problems.push(`${at('departures', row.row)}: ${M.saleClosesAfter}`);
    }
  }

  const byDeparture = yesNo(draft.cruise, 'faresByDeparture') === true;
  const fareRows = new Map<string, number>();
  for (const row of children.fares) {
    const date = text(row, 'departureDate');
    if (byDeparture && !date) {
      problems.push(`${at('fares', row.row)}: ${M.fareDateRequired}`);
    } else if (!byDeparture && date) {
      problems.push(`${at('fares', row.row)}: ${M.fareDateNotExpected}`);
    } else if (date && !departureDates.has(date)) {
      problems.push(`${at('fares', row.row)}: ${M.unknownDeparture(date)}`);
    }
    const program = text(row, 'programPrice');
    const previous = text(row, 'previousPrice');
    if (program && previous && cents(previous) <= cents(program)) {
      problems.push(`${at('fares', row.row)}: ${M.previousPrice}`);
    }
    const fareKey = ['cabin', 'variant', 'occupancy', 'departureDate']
      .map((column) => normalizeForSearch(text(row, column) ?? ''))
      .join('|');
    const firstFare = fareRows.get(fareKey);
    if (firstFare) problems.push(`${at('fares', row.row)}: ${M.fareRepeated(firstFare)}`);
    else fareRows.set(fareKey, row.row);
  }

  for (const row of children.hotels) {
    const date = text(row, 'departureDate');
    if (date && !departureDates.has(date)) {
      problems.push(`${at('hotels', row.row)}: ${M.unknownDeparture(date)}`);
    }
    const checkIn = text(row, 'checkIn');
    const checkOut = text(row, 'checkOut');
    if (checkIn && checkOut && checkOut <= checkIn) {
      problems.push(`${at('hotels', row.row)}: ${M.hotelDates}`);
    }
  }

  const segments = new Set<string>();
  for (const row of children.flights) {
    const segment = text(row, 'segment');
    if (!segment) continue;
    if (segments.has(segment)) problems.push(`${at('flights', row.row)}: ${M.flightRepeated}`);
    segments.add(segment);
  }

  const tiers = children.cancellation.flatMap((row) => {
    const daysBeforeMin = integer(row, 'daysFrom');
    const penaltyType = text(row, 'penaltyType') as PenaltyType | null;
    const penaltyValue = text(row, 'penaltyValue');
    return daysBeforeMin === null || !penaltyType || !penaltyValue
      ? []
      : [{ daysBeforeMin, daysBeforeMax: integer(row, 'daysTo'), penaltyType, penaltyValue }];
  });
  if (tiers.length > 0 && tiers.length === children.cancellation.length) {
    const issues = validateCancellationTiers(tiers);
    if (issues.length > 0) problems.push(M.cancellation(issues.map(describeTierIssue).join(' ')));
  }

  const deadline = text(draft.cruise, 'saleDeadline');
  const publishFrom = text(draft.cruise, 'publishFrom');
  if (deadline && publishFrom && publishFrom >= deadline) problems.push(M.publishFromAfterDeadline);

  const days = [...children.itinerary].sort(
    (a, b) => (integer(a, 'day') ?? 0) - (integer(b, 'day') ?? 0),
  );
  days.forEach((row, index) => {
    const day = integer(row, 'day');
    if (day !== null && day !== index + 1) {
      problems.push(`${at('itinerary', row.row)}: ${M.dayOrder(index + 1, day)}`);
    }
    const type = text(row, 'dayType');
    const hasPort = text(row, 'port') !== null;
    const arrival = text(row, 'arrival');
    const leaves = text(row, 'departure');
    if (type === 'PORT') {
      if (index === 0 && arrival)
        problems.push(`${at('itinerary', row.row)}: ${M.firstDayArrival}`);
      if (index > 0 && index === days.length - 1 && leaves) {
        problems.push(`${at('itinerary', row.row)}: ${M.lastDayDeparture}`);
      }
      if (arrival && leaves && leaves <= arrival) {
        problems.push(`${at('itinerary', row.row)}: ${M.departureBeforeArrival}`);
      }
    }
    if (type === 'PORT' && !hasPort)
      problems.push(`${at('itinerary', row.row)}: ${M.portRequired}`);
    if (
      type === 'AT_SEA' &&
      (hasPort || text(row, 'arrival') !== null || text(row, 'departure') !== null)
    ) {
      problems.push(`${at('itinerary', row.row)}: ${M.seaWithPort}`);
    }
  });
  children.itinerary = days;
};

/**
 * HU-CRU-54 · Lee las hojas del Excel con la plantilla (D-87): agrupa las filas por el código del
 * crucero y junta los problemas de cada uno. No consulta la base: eso lo hace el caso de uso.
 */
export const parsePackageImport = (
  sheets: Map<string, SheetRows>,
  /** Hoy en Santiago (`AAAA-MM-DD`): las salidas deben ser posteriores. */
  today: string,
): ParsedImport => {
  const fileProblems: string[] = [];
  const [cruiseSheet, ...childSheets] = IMPORT_SHEETS;
  const cruiseRows = findSheet(sheets, cruiseSheet!);
  if (!cruiseRows) return { fileProblems: [M.missingSheet(cruiseSheet!.name)], drafts: [] };

  const cruises = readSheet(cruiseSheet!, cruiseRows, fileProblems);
  if (!cruises) return { fileProblems, drafts: [] };
  if (cruises.length === 0) return { fileProblems: [M.noCruises], drafts: [] };
  if (cruises.length > PACKAGE_IMPORT_MAX_PACKAGES) {
    return {
      fileProblems: [M.tooManyCruises(cruises.length, PACKAGE_IMPORT_MAX_PACKAGES)],
      drafts: [],
    };
  }

  const drafts: ImportDraft[] = [];
  const byCode = new Map<string, ImportDraft>();
  for (const { row, problems } of cruises) {
    const code = (text(row, 'code') ?? '').toLowerCase();
    const draft: ImportDraft = {
      code,
      title: text(row, 'title') ?? '',
      row: row.row,
      problems: [...problems],
      cruise: row,
      children: Object.fromEntries(CHILD_SHEETS.map((key) => [key, []])) as unknown as Record<
        ChildSheetKey,
        ImportRow[]
      >,
    };
    const first = code ? byCode.get(code) : undefined;
    if (first) draft.problems.push(M.codeRepeated(code, first.row));
    else if (code) byCode.set(code, draft);
    drafts.push(draft);
  }

  for (const sheet of childSheets) {
    const rows = findSheet(sheets, sheet);
    if (!rows) continue;
    const read = readSheet(sheet, rows, fileProblems);
    for (const { row, problems } of read ?? []) {
      const code = (text(row, 'code') ?? '').toLowerCase();
      const draft = byCode.get(code);
      if (!draft) {
        if (code) fileProblems.push(`${M.at(sheet.name, row.row)}: ${M.unknownCode(code)}`);
        else fileProblems.push(...problems);
        continue;
      }
      draft.problems.push(...problems);
      draft.children[sheet.key as ChildSheetKey].push(row);
    }
  }

  drafts.forEach((draft) => checkDraft(draft, today));
  return { fileProblems, drafts };
};
