import { Injectable } from '@nestjs/common';
import { strFromU8, strToU8, unzipSync, zipSync, type Unzipped } from 'fflate';
import {
  SpreadsheetFormatError,
  type CellValue,
  type SheetRows,
  type SpreadsheetCodec,
  type SpreadsheetSheet,
} from '../domain/spreadsheet.js';

/** Tope de lo descomprimido: un `.xlsx` de 5 MB no debería pasar de esto (bomba ZIP). */
const MAX_PART_BYTES = 40 * 1024 * 1024;
const MAX_TOTAL_BYTES = 80 * 1024 * 1024;
const MAX_ROWS = 20_000;
const MAX_COLUMNS = 200;

const FORMAT_MESSAGE = 'El archivo no es un Excel (.xlsx) válido.';

const ENTITIES: Record<string, string> = {
  lt: '<',
  gt: '>',
  amp: '&',
  quot: '"',
  apos: "'",
};

/** Texto de un nodo XML: entidades y los escapes `_xHHHH_` de Excel. */
const decodeXml = (text: string): string =>
  text
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
      if (entity.startsWith('#x') || entity.startsWith('#X')) {
        return String.fromCodePoint(parseInt(entity.slice(2), 16));
      }
      if (entity.startsWith('#')) return String.fromCodePoint(parseInt(entity.slice(1), 10));
      return ENTITIES[entity.toLowerCase()] ?? match;
    })
    .replace(/_x([0-9a-f]{4})_/gi, (_match, hex: string) => String.fromCharCode(parseInt(hex, 16)));

/** XML 1.0 no admite caracteres de control salvo tabulación y saltos de línea. */
const isXmlChar = (char: string): boolean => {
  const code = char.charCodeAt(0);
  return code >= 0x20 || code === 0x09 || code === 0x0a || code === 0x0d;
};

const escapeXml = (text: string): string =>
  [...text]
    .filter(isXmlChar)
    .join('')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const attribute = (attributes: string, name: string): string | null => {
  const match = new RegExp(`(?:^|\\s)${name}\\s*=\\s*"([^"]*)"`).exec(attributes);
  return match ? decodeXml(match[1]!) : null;
};

/** Texto de los `<t>` de un `<si>` o `<is>`, sin la guía fonética (`<rPh>`). */
const richText = (xml: string): string => {
  const withoutPhonetic = xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '');
  let text = '';
  for (const match of withoutPhonetic.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>|<t\b[^>]*\/>/g)) {
    text += decodeXml(match[1] ?? '');
  }
  return text;
};

/** `B12` → columna 1 (base 0). */
const columnIndex = (reference: string): number => {
  const letters = /^[A-Z]+/i.exec(reference)?.[0].toUpperCase() ?? '';
  let index = 0;
  for (const letter of letters) index = index * 26 + (letter.charCodeAt(0) - 64);
  return index - 1;
};

const columnLetters = (index: number): string => {
  let letters = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    letters = String.fromCharCode(65 + ((n - 1) % 26)) + letters;
  }
  return letters;
};

const normalizePath = (target: string): string =>
  target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.\//, '')}`;

/**
 * Lee y escribe `.xlsx` (Office Open XML) en memoria con `fflate`, sin dependencias nativas ni de
 * escritura en disco (cPanel). Solo lee valores: textos, números, booleanos y fechas como número de
 * serie de Excel (las interpreta quien conoce la columna).
 */
@Injectable()
export class XlsxSpreadsheetCodec implements SpreadsheetCodec {
  read(data: Uint8Array): Map<string, SheetRows> {
    const parts = this.unzip(data);
    const text = (path: string): string | null => {
      const part = parts[path];
      return part ? strFromU8(part) : null;
    };
    const workbook = text('xl/workbook.xml');
    const relations = text('xl/_rels/workbook.xml.rels');
    if (!workbook || !relations) throw new SpreadsheetFormatError(FORMAT_MESSAGE);

    const targets = new Map<string, string>();
    for (const match of relations.matchAll(/<Relationship\b([^>]*)\/?>/g)) {
      const id = attribute(match[1]!, 'Id');
      const target = attribute(match[1]!, 'Target');
      if (id && target) targets.set(id, normalizePath(target));
    }
    const shared = this.sharedStrings(text('xl/sharedStrings.xml'));

    const sheets = new Map<string, SheetRows>();
    for (const match of workbook.matchAll(/<sheet\b([^>]*)\/?>/g)) {
      const name = attribute(match[1]!, 'name');
      const relation = /\br:id\s*=\s*"([^"]*)"/.exec(match[1]!)?.[1];
      const path = relation ? targets.get(relation) : undefined;
      const xml = path ? text(path) : null;
      if (name && xml !== null) sheets.set(name, this.sheetRows(xml, shared));
    }
    return sheets;
  }

  write(sheets: readonly SpreadsheetSheet[]): Uint8Array {
    const files: Record<string, Uint8Array> = {
      '[Content_Types].xml': strToU8(this.contentTypes(sheets.length)),
      '_rels/.rels': strToU8(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
          '</Relationships>',
      ),
      'xl/workbook.xml': strToU8(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
          sheets
            .map(
              (sheet, i) =>
                `<sheet name="${escapeXml(sheet.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`,
            )
            .join('') +
          '</sheets></workbook>',
      ),
      'xl/_rels/workbook.xml.rels': strToU8(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          sheets
            .map(
              (_sheet, i) =>
                `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`,
            )
            .join('') +
          `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
          '</Relationships>',
      ),
      'xl/styles.xml': strToU8(STYLES),
    };
    sheets.forEach((sheet, i) => {
      files[`xl/worksheets/sheet${i + 1}.xml`] = strToU8(this.sheetXml(sheet));
    });
    return zipSync(files, { level: 6 });
  }

  private unzip(data: Uint8Array): Unzipped {
    let total = 0;
    try {
      return unzipSync(data, {
        filter: (file) => {
          const wanted =
            file.name === 'xl/workbook.xml' ||
            file.name === 'xl/_rels/workbook.xml.rels' ||
            file.name === 'xl/sharedStrings.xml' ||
            /^xl\/worksheets\/[^/]+\.xml$/.test(file.name);
          if (!wanted) return false;
          total += file.originalSize;
          if (file.originalSize > MAX_PART_BYTES || total > MAX_TOTAL_BYTES) {
            throw new SpreadsheetFormatError('El Excel es demasiado grande para importarlo.');
          }
          return true;
        },
      });
    } catch (error) {
      if (error instanceof SpreadsheetFormatError) throw error;
      throw new SpreadsheetFormatError(FORMAT_MESSAGE);
    }
  }

  private sharedStrings(xml: string | null): string[] {
    if (!xml) return [];
    return [...xml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>|<si\b[^>]*\/>/g)].map((match) =>
      richText(match[1] ?? ''),
    );
  }

  private sheetRows(xml: string, shared: readonly string[]): SheetRows {
    const rows: SheetRows = [];
    const data = /<sheetData\b[^>]*>([\s\S]*?)<\/sheetData>/.exec(xml)?.[1] ?? '';
    let nextRow = 1;
    for (const rowMatch of data.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      const declared = Number(attribute(rowMatch[1]!, 'r'));
      const rowNumber = Number.isInteger(declared) && declared > 0 ? declared : nextRow;
      nextRow = rowNumber + 1;
      if (rowNumber > MAX_ROWS) {
        throw new SpreadsheetFormatError(`Una hoja tiene más de ${MAX_ROWS} filas.`);
      }
      const cells: CellValue[] = [];
      let nextColumn = 0;
      for (const cellMatch of (rowMatch[2] ?? '').matchAll(
        /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,
      )) {
        const attributes = cellMatch[1]!;
        const reference = attribute(attributes, 'r');
        const column = reference ? columnIndex(reference) : nextColumn;
        nextColumn = column + 1;
        if (column < 0 || column >= MAX_COLUMNS) continue;
        const value = this.cellValue(attribute(attributes, 't'), cellMatch[2] ?? '', shared);
        if (value === null) continue;
        while (cells.length < column) cells.push(null);
        cells[column] = value;
      }
      rows[rowNumber - 1] = cells;
    }
    for (let i = 0; i < rows.length; i += 1) rows[i] ??= [];
    return rows;
  }

  private cellValue(type: string | null, inner: string, shared: readonly string[]): CellValue {
    if (type === 'inlineStr') {
      const inline = /<is\b[^>]*>([\s\S]*?)<\/is>/.exec(inner)?.[1];
      return inline === undefined ? null : richText(inline);
    }
    const raw = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(inner)?.[1];
    if (raw === undefined) return null;
    const value = decodeXml(raw);
    switch (type) {
      case 's':
        return shared[Number(value)] ?? null;
      case 'str':
      case 'd':
        return value;
      case 'b':
        return value === '1';
      case 'e':
        return null;
      default: {
        const number = Number(value);
        return Number.isFinite(number) ? number : value;
      }
    }
  }

  private contentTypes(sheetCount: number): string {
    let sheets = '';
    for (let i = 1; i <= sheetCount; i += 1) {
      sheets += `<Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`;
    }
    return (
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      sheets +
      '</Types>'
    );
  }

  private sheetXml(sheet: SpreadsheetSheet): string {
    const view = sheet.headerRow
      ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
      : '<sheetViews><sheetView workbookViewId="0"/></sheetViews>';
    const columns = sheet.columns?.length
      ? `<cols>${sheet.columns
          .map(
            (column, i) =>
              `<col min="${i + 1}" max="${i + 1}" width="${column.width}" customWidth="1"/>`,
          )
          .join('')}</cols>`
      : '';
    const rows = sheet.rows
      .map((cells, r) => {
        // Estilos: 1 = encabezado (negrita con fondo), 2 = texto con ajuste de línea.
        const style = sheet.headerRow && r === 0 ? 1 : 2;
        const xml = cells
          .map((value, c) => this.cellXml(`${columnLetters(c)}${r + 1}`, value, style))
          .join('');
        return `<row r="${r + 1}">${xml}</row>`;
      })
      .join('');
    return (
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      view +
      columns +
      `<sheetData>${rows}</sheetData>` +
      '</worksheet>'
    );
  }

  private cellXml(reference: string, value: CellValue, style: number): string {
    if (value === null || value === '') return '';
    if (typeof value === 'number') return `<c r="${reference}" s="${style}"><v>${value}</v></c>`;
    if (typeof value === 'boolean') {
      return `<c r="${reference}" s="${style}" t="b"><v>${value ? 1 : 0}</v></c>`;
    }
    return `<c r="${reference}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
  }
}

/** Estilos mínimos: 0 normal, 1 encabezado, 2 texto ajustado arriba. Todo como texto ("@"). */
const STYLES =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font>' +
  '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>' +
  '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FF0B2545"/><bgColor indexed="64"/></patternFill></fill></fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="3">' +
  '<xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
  '<xf numFmtId="49" fontId="1" fillId="2" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>' +
  '<xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
  '</cellXfs>' +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
  '</styleSheet>';
