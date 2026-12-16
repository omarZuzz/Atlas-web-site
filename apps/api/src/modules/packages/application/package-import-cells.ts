import { USD_AMOUNT_PATTERN, isBusinessDate, normalizeForSearch } from '@atlas/shared';
import type { ImportColumn } from '../domain/package-import-template.js';
import type { CellValue } from '../domain/spreadsheet.js';

/** Valor de una celda ya interpretado según su columna. */
export type ImportValue = string | number | boolean | null;

export type CellResult = { ok: true; value: ImportValue } | { ok: false; problem: string };

const ok = (value: ImportValue): CellResult => ({ ok: true, value });
const bad = (problem: string): CellResult => ({ ok: false, problem });

/** Día 0 de las fechas de Excel (con el error del 29-02-1900 ya compensado). */
const EXCEL_EPOCH = Date.UTC(1899, 11, 30);
const MINUTES_PER_DAY = 24 * 60;

const pad = (n: number): string => String(n).padStart(2, '0');

/** Número de serie de Excel → `AAAA-MM-DD` y minutos del día. */
const fromSerial = (serial: number): { date: string; minutes: number } => {
  const totalMinutes = Math.round(serial * MINUTES_PER_DAY);
  const days = Math.floor(totalMinutes / MINUTES_PER_DAY);
  const date = new Date(EXCEL_EPOCH + days * 86_400_000);
  return {
    date: `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`,
    minutes: totalMinutes - days * MINUTES_PER_DAY,
  };
};

const formatMinutes = (minutes: number): string =>
  `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

/** `2027-01-10`, `10-01-2027` o `10/01/2027` → `2027-01-10`; `null` si no es una fecha real. */
const parseDateText = (text: string): string | null => {
  const yearFirst = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(text);
  const dayFirst = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(text);
  const [year, month, day] = yearFirst
    ? [yearFirst[1], yearFirst[2], yearFirst[3]]
    : dayFirst
      ? [dayFirst[3], dayFirst[2], dayFirst[1]]
      : [];
  if (!year || !month || !day) return null;
  const date = `${year}-${pad(Number(month))}-${pad(Number(day))}`;
  return isBusinessDate(date) ? date : null;
};

/** `9:05`, `09:05`, `09:05:00` o `9.05` → `09:05`. */
const parseTimeText = (text: string): string | null => {
  const match = /^(\d{1,2})[:.](\d{2})(?::\d{2})?$/.exec(text);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours < 24 && minutes < 60 ? `${pad(hours)}:${pad(minutes)}` : null;
};

/**
 * Monto USD como texto decimal (`'1048.50'`). Acepta `1048.50`, `1048,50`, `1.048,50` y `1,048.50`
 * (con o sin `$` y `USD`). Un punto seguido de tres dígitos (`1.048`) es separador de miles, como
 * se escribe en Chile.
 */
export const parseMoney = (raw: CellValue): string | null => {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) return null;
    const text = raw.toFixed(2).replace(/\.?0+$/, '');
    return USD_AMOUNT_PATTERN.test(text) ? text : null;
  }
  if (typeof raw !== 'string') return null;
  let text = raw.replace(/us\$|usd|\$|\s/gi, '');
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(text)) {
    text = text.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(text)) {
    text = text.replace(/,/g, '');
  } else if (/^\d+,\d{1,2}$/.test(text)) {
    text = text.replace(',', '.');
  }
  text = text.replace(/^0+(?=\d)/, '');
  return USD_AMOUNT_PATTERN.test(text) ? text.replace(/\.0+$/, '') : null;
};

const YES = new Set(['si', 's', 'yes', 'y', 'x', 'verdadero', 'true', '1']);
const NO = new Set(['no', 'n', 'falso', 'false', '0']);

const isBlank = (raw: CellValue): boolean =>
  raw === null || (typeof raw === 'string' && raw.trim() === '');

/** Interpreta una celda según su columna. Vacía = `null` (la obligatoriedad se revisa aparte). */
export const parseCell = (column: ImportColumn, raw: CellValue): CellResult => {
  if (isBlank(raw)) return ok(null);
  const text = typeof raw === 'string' ? raw.trim() : String(raw);
  switch (column.kind) {
    case 'text':
      return ok(text.replace(/\r\n?/g, '\n'));
    case 'integer': {
      const number = typeof raw === 'number' ? raw : Number(text.replace(/\./g, ''));
      return Number.isInteger(number) && number >= 0
        ? ok(number)
        : bad('escribe un número entero (sin decimales).');
    }
    case 'money': {
      const money = parseMoney(raw);
      return money === null
        ? bad('escribe un monto en USD, por ejemplo 1048 o 1048.50.')
        : ok(money);
    }
    case 'date': {
      const date = typeof raw === 'number' ? fromSerial(raw).date : parseDateText(text);
      return date && isBusinessDate(date) ? ok(date) : bad('escribe una fecha AAAA-MM-DD.');
    }
    case 'time': {
      if (typeof raw === 'number') {
        // Excel guarda la hora como fracción del día (0,5 = 12:00).
        if (raw < 0 || raw >= 1) return bad('escribe una hora HH:MM.');
        return ok(formatMinutes(fromSerial(raw).minutes));
      }
      const time = parseTimeText(text);
      return time ? ok(time) : bad('escribe una hora HH:MM.');
    }
    case 'dateTime': {
      if (typeof raw === 'number') {
        const { date, minutes } = fromSerial(raw);
        return ok(`${date}T${formatMinutes(minutes)}`);
      }
      const [datePart = '', timePart = ''] = text.split(/[\sT]+/);
      const date = parseDateText(datePart);
      const time = timePart ? parseTimeText(timePart) : null;
      return date && time
        ? ok(`${date}T${time}`)
        : bad('escribe la fecha y la hora: AAAA-MM-DD HH:MM.');
    }
    case 'yesNo': {
      if (typeof raw === 'boolean') return ok(raw);
      const key = normalizeForSearch(text);
      if (YES.has(key)) return ok(true);
      if (NO.has(key)) return ok(false);
      return bad('escribe Sí o No.');
    }
    case 'choice': {
      const key = normalizeForSearch(text);
      const choice = column.choices?.find(
        (option) =>
          normalizeForSearch(option.label) === key ||
          normalizeForSearch(option.value) === key ||
          option.aliases?.some((alias) => normalizeForSearch(alias) === key),
      );
      return choice
        ? ok(choice.value)
        : bad(
            `elige una opción: ${(column.choices ?? []).map((option) => option.label).join(' o ')}.`,
          );
    }
  }
};
