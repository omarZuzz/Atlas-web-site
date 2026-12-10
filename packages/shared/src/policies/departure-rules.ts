import { isBusinessDate } from './business-date.js';
import { normalizeForSearch } from './countries.js';
import { USD_AMOUNT_PATTERN } from './money.js';

/** HU-CRU-11 · Modalidad de fechas del paquete. */
export const PACKAGE_DATE_MODES = ['SINGLE', 'MULTIPLE'] as const;
export type PackageDateMode = (typeof PACKAGE_DATE_MODES)[number];

/** HU-CRU-12 · `EXPIRED` solo lo pone el sistema (HU-CRU-31). */
export const DEPARTURE_STATUSES = ['ACTIVE', 'SOLD_OUT', 'EXPIRED'] as const;
export type DepartureStatus = (typeof DEPARTURE_STATUSES)[number];
export const MANUAL_DEPARTURE_STATUSES = ['ACTIVE', 'SOLD_OUT'] as const;

export const PACKAGE_DEPARTURES_MAX = 200;
/** "Duplicar salida" propone la misma salida una semana después (criterio 1). */
export const DUPLICATE_DEPARTURE_DAYS = 7;
export const DEPARTURE_CAPACITY_MAX = 99999;

/** Suma días a una fecha de calendario `AAAA-MM-DD`. */
export const addDays = (date: string, days: number): string => {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
};

/** Regreso propuesto: zarpe + noches (editable). */
export const defaultReturnDate = (departureDate: string, nights: number): string =>
  addDays(departureDate, nights);

// ─── Dinero en centavos (cálculos en vivo del panel; la API usa Decimal) ───

/** `'457'` o `'457.5'` → 45750 centavos; `null` si no es un monto USD válido. */
export const usdToCents = (text: string): number | null => {
  const value = text.trim();
  if (!USD_AMOUNT_PATTERN.test(value)) return null;
  const [units = '0', decimals = ''] = value.split('.');
  return Number(units) * 100 + Number(decimals.padEnd(2, '0'));
};

/** 79900 → `'799.00'`. */
export const centsToUsd = (cents: number): string =>
  `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;

// ─── Importación de salidas desde CSV o tabla pegada (HU-CRU-12 · criterio 2) ───

export type DepartureImportError = 'columns' | 'date' | 'past' | 'price' | 'nights' | 'duplicate';
export type DepartureImportWarning = 'nightsMismatch' | 'portMismatch';

export interface DepartureImportRow {
  /** Línea del texto original, desde 1. */
  line: number;
  nights: number | null;
  departureDate: string | null;
  port: string;
  priceFromUsd: string | null;
  errors: DepartureImportError[];
  warnings: DepartureImportWarning[];
}

const HEADER_HINT = /fecha|noche|precio|puerto|date|price/i;

const splitLine = (line: string): string[] => {
  const separator = line.includes('\t') ? '\t' : line.includes(';') ? ';' : ',';
  return line.split(separator).map((cell) =>
    cell
      .trim()
      .replace(/^"(.*)"$/, '$1')
      .trim(),
  );
};

/** `2027-01-10`, `10/01/2027` o `10-01-2027` → `2027-01-10`. */
export const parseImportDate = (text: string): string | null => {
  const value = text.trim();
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
  const local = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(value);
  const parts = iso ? [iso[1], iso[2], iso[3]] : local ? [local[3], local[2], local[1]] : null;
  if (!parts) return null;
  const date = `${parts[0]}-${parts[1]!.padStart(2, '0')}-${parts[2]!.padStart(2, '0')}`;
  return isBusinessDate(date) ? date : null;
};

/**
 * `$1.673`, `1673`, `1,673.50`, `949 USD` → `'1673'`, `'1673.50'`, `'949'`. Un punto o una coma
 * seguidos de exactamente 3 dígitos se leen como separador de miles (formato es-CL).
 */
export const parseImportPrice = (text: string): string | null => {
  let value = text.replace(/usd|us\$|\$|\s/gi, '');
  if (!value) return null;
  const lastDot = value.lastIndexOf('.');
  const lastComma = value.lastIndexOf(',');
  if (lastDot >= 0 && lastComma >= 0) {
    const decimal = lastDot > lastComma ? '.' : ',';
    const thousands = decimal === '.' ? ',' : '.';
    value = value.split(thousands).join('').replace(decimal, '.');
  } else {
    const separator = lastDot >= 0 ? '.' : lastComma >= 0 ? ',' : null;
    if (separator) {
      const groups = value.split(separator);
      const thousands = groups.length > 2 || groups[groups.length - 1]!.length === 3;
      value = thousands ? groups.join('') : groups.join('.');
    }
  }
  return USD_AMOUNT_PATTERN.test(value) ? value.replace(/^0+(?=\d)/, '') : null;
};

/**
 * Lee las columnas noches, fecha, puerto y precio (en ese orden; la fila de títulos es opcional).
 * Devuelve cada fila con sus errores y avisos para la vista previa. El puerto no se guarda: es el
 * del paquete, y si no coincide solo se avisa.
 */
export const parseDepartureImport = (
  text: string,
  options: {
    today: string;
    packageNights: number;
    packagePort: string;
    existingDates?: readonly string[];
  },
): DepartureImportRow[] => {
  const lines = text.split(/\r?\n/);
  const seen = new Set(options.existingDates ?? []);
  const port = normalizeForSearch(options.packagePort);
  const rows: DepartureImportRow[] = [];
  const first = lines.findIndex((line) => line.trim());
  lines.forEach((raw, index) => {
    if (!raw.trim()) return;
    const cells = splitLine(raw);
    if (index === first && HEADER_HINT.test(raw)) return;
    const errors: DepartureImportError[] = [];
    const warnings: DepartureImportWarning[] = [];
    if (cells.length < 4) {
      rows.push({
        line: index + 1,
        nights: null,
        departureDate: null,
        port: '',
        priceFromUsd: null,
        errors: ['columns'],
        warnings,
      });
      return;
    }
    const [nightsText = '', dateText = '', portText = '', priceText = ''] = cells;
    const nights = /^\d{1,3}$/.test(nightsText) ? Number(nightsText) : null;
    if (nights === null || nights < 1) errors.push('nights');
    else if (nights !== options.packageNights) warnings.push('nightsMismatch');
    const departureDate = parseImportDate(dateText);
    if (!departureDate) errors.push('date');
    else if (departureDate <= options.today) errors.push('past');
    else if (seen.has(departureDate)) errors.push('duplicate');
    if (departureDate) seen.add(departureDate);
    const priceFromUsd = parseImportPrice(priceText);
    if (!priceFromUsd) errors.push('price');
    const rowPort = normalizeForSearch(portText);
    if (rowPort && port && !rowPort.includes(port) && !port.includes(rowPort)) {
      warnings.push('portMismatch');
    }
    rows.push({
      line: index + 1,
      nights,
      departureDate,
      port: portText,
      priceFromUsd,
      errors,
      warnings,
    });
  });
  return rows;
};

// ─── Tarifas (HU-CRU-13) ───

export const FARE_OCCUPANCY = { min: 1, max: 4, default: 2 } as const;
export const FARE_VARIANT_NAME_MAX = 80;
export const PACKAGE_FARES_MAX = 300;

/** Clave de duplicado: misma categoría + variante + salida (criterio 5). */
export const fareKey = (fare: {
  cabinCategoryId: string;
  variantName: string | null;
  departureId: string | null;
}): string =>
  [fare.cabinCategoryId, normalizeForSearch(fare.variantName ?? ''), fare.departureId ?? '*'].join(
    '|',
  );
