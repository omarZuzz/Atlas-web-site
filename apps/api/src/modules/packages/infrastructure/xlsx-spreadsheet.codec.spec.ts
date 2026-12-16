import { strToU8, zipSync } from 'fflate';
import { SpreadsheetFormatError } from '../domain/spreadsheet.js';
import { XlsxSpreadsheetCodec } from './xlsx-spreadsheet.codec.js';

const codec = new XlsxSpreadsheetCodec();

const xml = (body: string) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${body}`;

/** Libro mínimo como lo guarda Excel: textos compartidos, números, booleanos y celdas salteadas. */
const excelLikeWorkbook = (): Uint8Array =>
  zipSync({
    'xl/workbook.xml': strToU8(
      xml(
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
          '<sheets><sheet name="Cruceros" sheetId="1" r:id="rId1"/></sheets></workbook>',
      ),
    ),
    'xl/_rels/workbook.xml.rels': strToU8(
      xml(
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
      ),
    ),
    'xl/sharedStrings.xml': strToU8(
      xml(
        '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
          '<si><t>Código</t></si><si><r><t>Caribe </t></r><r><t>&amp; Bahamas</t></r></si></sst>',
      ),
    ),
    'xl/worksheets/sheet1.xml': strToU8(
      xml(
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' +
          '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row>' +
          '<row r="3"><c r="A3"><v>46397</v></c><c r="B3" t="b"><v>1</v></c><c r="C3" t="inlineStr"><is><t>Sí</t></is></c></row>' +
          '</sheetData></worksheet>',
      ),
    ),
  });

describe('XlsxSpreadsheetCodec', () => {
  it('lee un libro de Excel con textos compartidos, números, booleanos y filas salteadas', () => {
    const rows = codec.read(excelLikeWorkbook()).get('Cruceros');
    expect(rows).toEqual([['Código', null, 'Caribe & Bahamas'], [], [46397, true, 'Sí']]);
  });

  it('lee lo que escribe, con caracteres especiales', () => {
    const data = codec.write([
      { name: 'Instrucciones', rows: [['Paso 1 <importante> & "listo"'], ['línea 1\nlínea 2']] },
      {
        name: 'Tarifas',
        rows: [
          ['Cabina', 'Precio'],
          ['Interior', 457],
        ],
        headerRow: true,
      },
    ]);
    const sheets = codec.read(data);
    expect([...sheets.keys()]).toEqual(['Instrucciones', 'Tarifas']);
    expect(sheets.get('Instrucciones')).toEqual([
      ['Paso 1 <importante> & "listo"'],
      ['línea 1\nlínea 2'],
    ]);
    expect(sheets.get('Tarifas')).toEqual([
      ['Cabina', 'Precio'],
      ['Interior', 457],
    ]);
  });

  it('rechaza un archivo que no es un Excel', () => {
    expect(() => codec.read(strToU8('esto no es un zip'))).toThrow(SpreadsheetFormatError);
    expect(() => codec.read(zipSync({ 'hola.txt': strToU8('hola') }))).toThrow(
      SpreadsheetFormatError,
    );
  });
});
