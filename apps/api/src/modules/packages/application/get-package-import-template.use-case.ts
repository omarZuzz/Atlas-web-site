import { Inject, Injectable } from '@nestjs/common';
import { PACKAGE_IMPORT_MAX_PACKAGES } from '@atlas/shared';
import {
  IMPORT_AI_PROMPT,
  IMPORT_SHEETS,
  INSTRUCTIONS_SHEET_NAME,
  type ImportColumn,
} from '../domain/package-import-template.js';
import {
  SPREADSHEET_CODEC,
  type SheetRows,
  type SpreadsheetCodec,
  type SpreadsheetSheet,
} from '../domain/spreadsheet.js';

export const PACKAGE_IMPORT_TEMPLATE_FILE_NAME = 'plantilla-cruceros-atlas.xlsx';

const allowedValues = (column: ImportColumn): string => {
  if (column.choices) return column.choices.map((choice) => choice.label).join(' / ');
  return column.help;
};

/** La hoja "Instrucciones": pasos, texto para la IA y la referencia de cada columna. */
const instructions = (): SheetRows => {
  const rows: SheetRows = [
    ['Plantilla para importar cruceros a Atlas'],
    [],
    ['Cómo usarla'],
    ['1. Llena una fila por crucero en la hoja "Cruceros" y sus datos en las demás hojas.'],
    ['2. Las hojas se unen por la columna "Código" del crucero.'],
    [
      '3. No cambies los nombres de las hojas ni de las columnas. Las hojas opcionales pueden quedar vacías.',
    ],
    ['4. En el panel: Paquetes → Importar desde Excel. Primero revisa y después crea.'],
    [
      `5. Los cruceros se crean Inactivos. Un código que ya existe se salta. Máximo ${PACKAGE_IMPORT_MAX_PACKAGES} cruceros por archivo.`,
    ],
    ['6. Las fotos se suben después en el panel.'],
    [],
    ['Texto para pegarle a la IA junto con el PDF'],
    [IMPORT_AI_PROMPT],
    [],
    ['Hoja', 'Columna', 'Obligatoria', 'Qué escribir', 'Ejemplo'],
  ];
  for (const sheet of IMPORT_SHEETS) {
    rows.push([sheet.name, '', '', sheet.help, '']);
    for (const column of sheet.columns) {
      rows.push([
        '',
        column.header,
        column.required ? 'Sí' : 'No',
        column.choices ? `${allowedValues(column)}. ${column.help}` : column.help,
        column.example,
      ]);
    }
  }
  return rows;
};

/** HU-CRU-54 · Plantilla vacía de Excel para importar cruceros (D-87). */
@Injectable()
export class GetPackageImportTemplateUseCase {
  constructor(@Inject(SPREADSHEET_CODEC) private readonly codec: SpreadsheetCodec) {}

  execute(): Uint8Array {
    const sheets: SpreadsheetSheet[] = [
      {
        name: INSTRUCTIONS_SHEET_NAME,
        rows: instructions(),
        columns: [{ width: 22 }, { width: 32 }, { width: 12 }, { width: 70 }, { width: 30 }],
      },
      ...IMPORT_SHEETS.map((sheet) => ({
        name: sheet.name,
        rows: [sheet.columns.map((column) => column.header)],
        columns: sheet.columns.map((column) => ({ width: column.width ?? 16 })),
        headerRow: true,
      })),
    ];
    return this.codec.write(sheets);
  }
}
