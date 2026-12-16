/**
 * Puerto para leer y escribir hojas de cálculo `.xlsx` (HU-CRU-54). El dominio solo ve filas de
 * celdas; el formato del archivo es asunto de `infrastructure/`.
 */
export type CellValue = string | number | boolean | null;

/** Filas de una hoja, desde la fila 1; una fila vacía es `[]`. */
export type SheetRows = CellValue[][];

export interface SpreadsheetColumnStyle {
  width: number;
}

export interface SpreadsheetSheet {
  name: string;
  rows: SheetRows;
  /** Ancho de cada columna, en caracteres. */
  columns?: SpreadsheetColumnStyle[];
  /** La fila 1 va en negrita, con fondo y fija al desplazarse. */
  headerRow?: boolean;
}

/** El archivo no es un `.xlsx` legible (o es sospechosamente grande al descomprimir). */
export class SpreadsheetFormatError extends Error {}

export interface SpreadsheetCodec {
  /** Hojas por nombre, en el orden del libro. Lanza `SpreadsheetFormatError`. */
  read(data: Uint8Array): Map<string, SheetRows>;
  write(sheets: readonly SpreadsheetSheet[]): Uint8Array;
}

export const SPREADSHEET_CODEC = Symbol('SPREADSHEET_CODEC');
