import type { SheetRows } from '../domain/spreadsheet.js';
import { parsePackageImport } from './package-import-parser.js';

const CRUISE_HEADER = [
  'Código',
  'Título',
  'Naviera',
  'Barco',
  'Región',
  'Puerto de salida',
  'Noches',
  'Tarifas por salida',
];
const cruise = (code: string, byDeparture = 'No') => [
  code,
  'Caribe y Bahamas',
  'MSC Cruceros',
  'MSC Meraviglia',
  'Caribe',
  'Miami',
  7,
  byDeparture,
];

const book = (sheets: Record<string, SheetRows>) => new Map(Object.entries(sheets));
const TODAY = '2026-12-16';
const parse = (sheets: Map<string, SheetRows>) => parsePackageImport(sheets, TODAY);

describe('parsePackageImport', () => {
  it('avisa si falta la hoja Cruceros o una columna obligatoria', () => {
    expect(parse(book({})).fileProblems).toEqual([
      'Falta la hoja "Cruceros". Descarga la plantilla y úsala sin cambiar los nombres de las hojas.',
    ]);
    const { fileProblems, drafts } = parse(
      book({ Cruceros: [CRUISE_HEADER.filter((header) => header !== 'Barco')] }),
    );
    expect(drafts).toEqual([]);
    expect(fileProblems).toHaveLength(1);
    expect(fileProblems[0]).toContain('Barco');
  });

  it('agrupa las filas por código, sin importar mayúsculas ni el orden de las columnas', () => {
    const { fileProblems, drafts } = parse(
      book({
        cruceros: [CRUISE_HEADER, cruise('Caribe-2027'), []],
        Salidas: [
          ['Fecha de regreso', 'Código', 'Fecha de zarpe'],
          ['2027-01-17', 'caribe-2027', '2027-01-10'],
        ],
      }),
    );
    expect(fileProblems).toEqual([]);
    expect(drafts).toHaveLength(1);
    expect(drafts[0]!.code).toBe('caribe-2027');
    expect(drafts[0]!.problems).toEqual([]);
    expect(drafts[0]!.children.departures[0]!.values).toMatchObject({
      departureDate: '2027-01-10',
      returnDate: '2027-01-17',
    });
  });

  it('marca códigos inválidos o repetidos y filas de códigos desconocidos', () => {
    const { fileProblems, drafts } = parse(
      book({
        Cruceros: [CRUISE_HEADER, cruise('caribe 2027'), cruise('miami'), cruise('MIAMI')],
        Salidas: [
          ['Código', 'Fecha de zarpe', 'Fecha de regreso'],
          ['otro', '2027-01-10', '2027-01-17'],
        ],
      }),
    );
    expect(drafts[0]!.problems).toHaveLength(1);
    expect(drafts[0]!.problems[0]).toContain('caribe 2027');
    expect(drafts[1]!.problems).toEqual([]);
    expect(drafts[2]!.problems).toHaveLength(1);
    expect(drafts[2]!.problems[0]).toContain('fila 3');
    expect(fileProblems).toEqual([
      'Hoja "Salidas", fila 2: el código «otro» no está en la hoja "Cruceros".',
    ]);
  });

  it('revisa salidas, tarifas por salida e itinerario entre filas', () => {
    const { drafts } = parse(
      book({
        Cruceros: [CRUISE_HEADER, cruise('caribe', 'Sí')],
        Salidas: [
          ['Código', 'Fecha de zarpe', 'Fecha de regreso'],
          ['caribe', '2027-01-10', '2027-01-09'],
          ['caribe', '2027-01-10', '2027-01-17'],
        ],
        Tarifas: [
          [
            'Código',
            'Fecha de zarpe',
            'Cabina',
            'Ocupación',
            'Precio programa por pasajero (USD)',
            'Impuestos por pasajero (USD)',
          ],
          ['caribe', '', 'Interior', 2, 457, 342],
          ['caribe', '2027-02-01', 'Interior', 2, 457, 342],
        ],
        Itinerario: [
          ['Código', 'Día', 'Tipo', 'Puerto', 'Llegada'],
          ['caribe', 1, 'Puerto', '', ''],
          ['caribe', 3, 'Navegación', '', '08:00'],
        ],
      }),
    );
    expect(drafts[0]!.problems).toEqual([
      'Hoja "Salidas", fila 2: la fecha de regreso es anterior a la de zarpe.',
      expect.stringContaining('Hoja "Salidas", fila 3: '),
      expect.stringContaining('Hoja "Tarifas", fila 2: '),
      'Hoja "Tarifas", fila 3: no hay una salida del 2027-02-01 en la hoja "Salidas".',
      'Hoja "Itinerario", fila 2: un día de tipo Puerto necesita el puerto.',
      expect.stringContaining('Hoja "Itinerario", fila 3: '),
      'Hoja "Itinerario", fila 3: un día de navegación no lleva puerto ni horas.',
    ]);
  });

  it('informa las celdas con valores que no se entienden', () => {
    const { drafts } = parse(
      book({ Cruceros: [CRUISE_HEADER, [...cruise('caribe').slice(0, 6), 'siete', 'No']] }),
    );
    expect(drafts[0]!.problems).toEqual([expect.stringContaining('Noches')]);
  });

  it('revisa las reglas de los pasos antes de crear: cancelación, salidas pasadas, horas y precios', () => {
    const { drafts } = parse(
      book({
        Cruceros: [CRUISE_HEADER, cruise('serena')],
        Salidas: [
          ['Código', 'Fecha de zarpe', 'Fecha de regreso'],
          ['serena', '2026-12-10', '2026-12-17'],
        ],
        Tarifas: [
          [
            'Código',
            'Cabina',
            'Ocupación',
            'Precio programa por pasajero (USD)',
            'Impuestos por pasajero (USD)',
            'Precio anterior (USD)',
          ],
          ['serena', 'Interior', 2, 457, 342, 400],
          ['serena', 'Interior', 'Doble', 500, 342, ''],
        ],
        Itinerario: [
          ['Código', 'Día', 'Tipo', 'Puerto', 'Llegada', 'Salida'],
          ['serena', 1, 'Puerto', 'Buenos Aires', '08:00', '17:00'],
          ['serena', 2, 'Puerto', 'Montevideo', '18:00', '09:00'],
        ],
        Cancelación: [
          ['Código', 'Desde (días antes)', 'Hasta (días antes)', 'Tipo de penalidad', 'Valor'],
          ['serena', 0, 30, 'Porcentaje del total', 100],
          ['serena', 31, 60, 'Porcentaje del total', 50],
          ['serena', 61, 90, 'Porcentaje del total', 25],
        ],
      }),
    );
    expect(drafts[0]!.problems).toEqual([
      'Hoja "Salidas", fila 2: la salida del 2026-12-10 ya pasó: solo se cargan salidas futuras.',
      'Hoja "Tarifas", fila 2: el precio anterior debe ser mayor que el precio del programa.',
      'Hoja "Tarifas", fila 3: la tarifa se repite (misma cabina, variante, ocupación y salida que la fila 2).',
      'Hoja "Cancelación": El último tramo (61 a 90 días) debe quedar abierto: deja "Hasta" vacío para cubrir "o más".',
      'Hoja "Itinerario", fila 2: el día 1 es el embarque: deja vacía la hora de llegada.',
      'Hoja "Itinerario", fila 3: el último día es el desembarque: deja vacía la hora de salida.',
      'Hoja "Itinerario", fila 3: la hora de salida debe ser posterior a la de llegada.',
    ]);
  });
});
