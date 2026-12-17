/**
 * HU-CRU-54 · Plantilla de Excel para importar cruceros (D-87). Una sola definición sirve para
 * generar la plantilla y para leerla, así las columnas nunca se desalinean. Las hojas se unen por
 * la columna "Código" del crucero.
 */
export type ImportCellKind =
  'text' | 'integer' | 'money' | 'date' | 'time' | 'dateTime' | 'yesNo' | 'choice';

export interface ImportChoice {
  label: string;
  value: string;
  /** Otras formas aceptadas (sin mayúsculas ni tildes). */
  aliases?: readonly string[];
}

export interface ImportColumn {
  key: string;
  header: string;
  kind: ImportCellKind;
  required?: boolean;
  choices?: readonly ImportChoice[];
  help: string;
  example: string;
  /** Ancho en caracteres en la plantilla. */
  width?: number;
}

export type ImportSheetKey =
  | 'cruises'
  | 'departures'
  | 'fares'
  | 'itinerary'
  | 'flights'
  | 'hotels'
  | 'transfers'
  | 'inclusions'
  | 'cancellation'
  | 'extras';

export interface ImportSheet {
  key: ImportSheetKey;
  name: string;
  help: string;
  columns: readonly ImportColumn[];
}

export const INSTRUCTIONS_SHEET_NAME = 'Instrucciones';

const CODE: ImportColumn = {
  key: 'code',
  header: 'Código',
  kind: 'text',
  required: true,
  help: 'El mismo código del crucero en la hoja "Cruceros".',
  example: 'caribe-msc-meraviglia-2027',
  width: 30,
};

const DATE_HELP = 'Fecha AAAA-MM-DD (o DD-MM-AAAA).';
const DATE_TIME_HELP = 'Fecha y hora de Chile continental: AAAA-MM-DD HH:MM.';
const MONEY_HELP = 'Monto en USD, sin símbolo: 1048 o 1048.50.';
const YES_NO_HELP = 'Sí o No.';

export const IMPORT_SHEETS: readonly ImportSheet[] = [
  {
    key: 'cruises',
    name: 'Cruceros',
    help: 'Una fila por crucero. La naviera y el barco deben existir en el panel (con sus fotos).',
    columns: [
      {
        ...CODE,
        help: 'Código único del crucero: minúsculas, números y guiones. Será su dirección en la web y une las demás hojas. Si ya existe un crucero con ese código, no se toca.',
      },
      {
        key: 'title',
        header: 'Título',
        kind: 'text',
        required: true,
        help: 'Máximo 120 caracteres.',
        example: 'Caribe y Bahamas en MSC Meraviglia',
        width: 40,
      },
      {
        key: 'cruiseLine',
        header: 'Naviera',
        kind: 'text',
        required: true,
        help: 'Nombre exacto de la naviera en el panel.',
        example: 'MSC Cruceros',
        width: 20,
      },
      {
        key: 'ship',
        header: 'Barco',
        kind: 'text',
        required: true,
        help: 'Nombre exacto del barco en el panel (de esa naviera).',
        example: 'MSC Meraviglia',
        width: 22,
      },
      {
        key: 'region',
        header: 'Región',
        kind: 'text',
        required: true,
        help: 'Nombre de una región activa del panel.',
        example: 'Caribe',
        width: 16,
      },
      {
        key: 'departurePort',
        header: 'Puerto de salida',
        kind: 'text',
        required: true,
        help: 'Nombre del puerto. Si no existe en el panel, se crea con el país de la columna siguiente.',
        example: 'Miami',
        width: 20,
      },
      {
        key: 'departurePortCountry',
        header: 'País del puerto de salida',
        kind: 'text',
        help: 'Código de 2 letras del país (US, IT, CL…). Solo hace falta si el puerto no existe.',
        example: 'US',
        width: 12,
      },
      {
        key: 'nights',
        header: 'Noches',
        kind: 'integer',
        required: true,
        help: 'Número de noches. Si hay itinerario, las noches salen de sus días.',
        example: '7',
        width: 10,
      },
      {
        key: 'summary',
        header: 'Resumen',
        kind: 'text',
        help: 'Texto corto para la tarjeta (máximo 300 caracteres).',
        example: 'Siete noches por el Caribe con salida desde Miami.',
        width: 40,
      },
      {
        key: 'description',
        header: 'Descripción',
        kind: 'text',
        help: 'Texto largo de la ficha (máximo 1.500 caracteres).',
        example: 'Recorre Ocho Ríos, Georgetown y Cozumel…',
        width: 50,
      },
      {
        key: 'specialEvent',
        header: 'Evento especial',
        kind: 'text',
        help: 'Opcional. Nombre de un evento activo del panel.',
        example: '',
        width: 18,
      },
      {
        key: 'badges',
        header: 'Etiquetas',
        kind: 'text',
        help: 'Opcional. Hasta 4, separadas por coma.',
        example: 'Todo incluido, Ideal familias',
        width: 24,
      },
      {
        key: 'pdfUrl',
        header: 'Enlace del folleto PDF',
        kind: 'text',
        help: 'Opcional. URL que empieza con https://.',
        example: '',
        width: 24,
      },
      {
        key: 'metaTitle',
        header: 'Título SEO',
        kind: 'text',
        help: 'Opcional.',
        example: '',
        width: 20,
      },
      {
        key: 'metaDescription',
        header: 'Descripción SEO',
        kind: 'text',
        help: 'Opcional.',
        example: '',
        width: 24,
      },
      {
        key: 'faresByDeparture',
        header: 'Tarifas por salida',
        kind: 'yesNo',
        help: `${YES_NO_HELP} Sí, si cada salida tiene sus propias tarifas (entonces la hoja "Tarifas" indica la fecha de zarpe). Vacío = No.`,
        example: 'No',
        width: 12,
      },
      {
        key: 'tipsIncluded',
        header: 'Propinas incluidas',
        kind: 'yesNo',
        help: `${YES_NO_HELP} Vacío = No.`,
        example: 'No',
        width: 12,
      },
      {
        key: 'tipsPrepaid',
        header: 'Propina prepagada por noche (USD)',
        kind: 'money',
        help: `Opcional. ${MONEY_HELP} Vacío = la de la naviera.`,
        example: '16.50',
        width: 16,
      },
      {
        key: 'tipsOnboard',
        header: 'Propina a bordo por noche (USD)',
        kind: 'money',
        help: `Opcional. ${MONEY_HELP} Vacío = la de la naviera.`,
        example: '18',
        width: 16,
      },
      {
        key: 'conditions',
        header: 'Condiciones',
        kind: 'text',
        help: 'Opcional. Texto de las condiciones. Vacío = la plantilla general.',
        example: '',
        width: 40,
      },
      {
        key: 'saleDeadline',
        header: 'Fecha límite de venta',
        kind: 'dateTime',
        help: `Opcional. ${DATE_TIME_HELP}`,
        example: '2026-12-20 23:59',
        width: 18,
      },
      {
        key: 'publishFrom',
        header: 'Publicar desde',
        kind: 'dateTime',
        help: `Opcional. ${DATE_TIME_HELP} El crucero se publica solo en esa fecha si está completo.`,
        example: '',
        width: 18,
      },
    ],
  },
  {
    key: 'departures',
    name: 'Salidas',
    help: 'Una fila por fecha de zarpe. Con una sola fila, el crucero queda con fecha única.',
    columns: [
      CODE,
      {
        key: 'departureDate',
        header: 'Fecha de zarpe',
        kind: 'date',
        required: true,
        help: DATE_HELP,
        example: '2027-01-10',
        width: 14,
      },
      {
        key: 'returnDate',
        header: 'Fecha de regreso',
        kind: 'date',
        required: true,
        help: DATE_HELP,
        example: '2027-01-17',
        width: 14,
      },
      {
        key: 'priceFrom',
        header: 'Precio desde (USD)',
        kind: 'money',
        help: `Opcional. ${MONEY_HELP} Si hay tarifas, se calcula solo.`,
        example: '',
        width: 14,
      },
      {
        key: 'taxes',
        header: 'Tasas (USD)',
        kind: 'money',
        help: `Opcional. ${MONEY_HELP}`,
        example: '',
        width: 12,
      },
      {
        key: 'capacity',
        header: 'Cupos',
        kind: 'integer',
        help: 'Opcional. Número de cupos.',
        example: '',
        width: 10,
      },
      {
        key: 'status',
        header: 'Estado',
        kind: 'choice',
        choices: [
          { label: 'Activa', value: 'ACTIVE', aliases: ['a la venta', 'disponible'] },
          { label: 'Agotada', value: 'SOLD_OUT', aliases: ['sin cupos'] },
        ],
        help: 'Activa o Agotada. Vacío = Activa.',
        example: 'Activa',
        width: 12,
      },
      {
        key: 'saleClosesAt',
        header: 'Cierre de venta',
        kind: 'dateTime',
        help: `Opcional. ${DATE_TIME_HELP}`,
        example: '',
        width: 18,
      },
    ],
  },
  {
    key: 'fares',
    name: 'Tarifas',
    help: 'Una fila por cabina y ocupación. Las cabinas que el barco no tenga se crean.',
    columns: [
      CODE,
      {
        key: 'departureDate',
        header: 'Fecha de zarpe',
        kind: 'date',
        help: `${DATE_HELP} Obligatoria si el crucero tiene "Tarifas por salida" = Sí; si no, déjala vacía.`,
        example: '',
        width: 14,
      },
      {
        key: 'cabin',
        header: 'Cabina',
        kind: 'text',
        required: true,
        help: 'Categoría de cabina del barco (Interior, Balcón…).',
        example: 'Interior',
        width: 18,
      },
      {
        key: 'variant',
        header: 'Variante',
        kind: 'text',
        help: 'Opcional. Por ejemplo "Bella" o "Fantástica".',
        example: '',
        width: 14,
      },
      {
        key: 'occupancy',
        header: 'Ocupación',
        kind: 'choice',
        required: true,
        choices: [
          { label: '1', value: '1', aliases: ['sencilla', 'single', 'individual'] },
          { label: '2', value: '2', aliases: ['doble', 'double'] },
          { label: '3', value: '3', aliases: ['triple'] },
          { label: '4', value: '4', aliases: ['cuadruple', 'quadruple'] },
        ],
        help: 'Pasajeros por cabina, de 1 a 4 (también sirve Sencilla, Doble, Triple o Cuádruple).',
        example: '2',
        width: 10,
      },
      {
        key: 'programPrice',
        header: 'Precio programa por pasajero (USD)',
        kind: 'money',
        required: true,
        help: MONEY_HELP,
        example: '457',
        width: 16,
      },
      {
        key: 'taxes',
        header: 'Impuestos por pasajero (USD)',
        kind: 'money',
        required: true,
        help: MONEY_HELP,
        example: '342',
        width: 16,
      },
      {
        key: 'previousPrice',
        header: 'Precio anterior (USD)',
        kind: 'money',
        help: `Opcional. ${MONEY_HELP} Debe ser mayor que el precio del programa.`,
        example: '',
        width: 14,
      },
      {
        key: 'guaranteed',
        header: 'Garantizada',
        kind: 'yesNo',
        help: `${YES_NO_HELP} Vacío = No.`,
        example: 'No',
        width: 12,
      },
    ],
  },
  {
    key: 'itinerary',
    name: 'Itinerario',
    help: 'Una fila por día, en orden. Los puertos que no existan se crean con su país.',
    columns: [
      CODE,
      {
        key: 'day',
        header: 'Día',
        kind: 'integer',
        required: true,
        help: 'Número del día: 1, 2, 3…',
        example: '1',
        width: 8,
      },
      {
        key: 'dayType',
        header: 'Tipo',
        kind: 'choice',
        required: true,
        choices: [
          { label: 'Puerto', value: 'PORT', aliases: ['escala'] },
          {
            label: 'Navegación',
            value: 'AT_SEA',
            aliases: ['en navegacion', 'alta mar', 'dia de navegacion', 'navegando'],
          },
        ],
        help: 'Puerto o Navegación.',
        example: 'Puerto',
        width: 12,
      },
      {
        key: 'port',
        header: 'Puerto',
        kind: 'text',
        help: 'Obligatorio si el tipo es Puerto. Vacío en los días de navegación.',
        example: 'Miami',
        width: 20,
      },
      {
        key: 'portCountry',
        header: 'País del puerto',
        kind: 'text',
        help: 'Código de 2 letras. Solo hace falta si el puerto no existe.',
        example: 'US',
        width: 12,
      },
      {
        key: 'arrival',
        header: 'Llegada',
        kind: 'time',
        help: 'Hora HH:MM. Vacía el día 1.',
        example: '',
        width: 10,
      },
      {
        key: 'departure',
        header: 'Salida',
        kind: 'time',
        help: 'Hora HH:MM. Vacía el último día.',
        example: '17:00',
        width: 10,
      },
      {
        key: 'note',
        header: 'Nota',
        kind: 'text',
        help: 'Opcional.',
        example: '',
        width: 24,
      },
    ],
  },
  {
    key: 'flights',
    name: 'Vuelos',
    help: 'Opcional. Si el crucero incluye vuelos, una fila por tramo.',
    columns: [
      CODE,
      {
        key: 'segment',
        header: 'Tramo',
        kind: 'choice',
        required: true,
        choices: [
          { label: 'Ida', value: 'OUTBOUND' },
          { label: 'Regreso', value: 'RETURN', aliases: ['vuelta'] },
        ],
        help: 'Ida o Regreso.',
        example: 'Ida',
        width: 10,
      },
      {
        key: 'airline',
        header: 'Aerolínea',
        kind: 'text',
        required: true,
        help: 'Nombre de la aerolínea.',
        example: 'LATAM',
        width: 16,
      },
      {
        key: 'departsAt',
        header: 'Sale',
        kind: 'dateTime',
        required: true,
        help: 'Fecha y hora local de salida del vuelo: AAAA-MM-DD HH:MM.',
        example: '2027-01-09 23:40',
        width: 18,
      },
      {
        key: 'arrivalTime',
        header: 'Llega',
        kind: 'time',
        help: 'Opcional. Hora HH:MM.',
        example: '',
        width: 10,
      },
    ],
  },
  {
    key: 'hotels',
    name: 'Hoteles',
    help: 'Opcional. Noches de hotel antes o después del crucero.',
    columns: [
      CODE,
      {
        key: 'departureDate',
        header: 'Fecha de zarpe',
        kind: 'date',
        help: `Opcional. ${DATE_HELP} Solo si el hotel es de una salida en particular.`,
        example: '',
        width: 14,
      },
      {
        key: 'timing',
        header: 'Momento',
        kind: 'choice',
        required: true,
        choices: [
          { label: 'Antes del crucero', value: 'PRE_CRUISE', aliases: ['antes', 'pre'] },
          { label: 'Después del crucero', value: 'POST_CRUISE', aliases: ['despues', 'post'] },
        ],
        help: 'Antes del crucero o Después del crucero.',
        example: 'Antes del crucero',
        width: 18,
      },
      {
        key: 'hotel',
        header: 'Hotel',
        kind: 'text',
        required: true,
        help: 'Nombre del hotel.',
        example: '',
        width: 20,
      },
      {
        key: 'city',
        header: 'Ciudad',
        kind: 'text',
        help: 'Opcional.',
        example: '',
        width: 14,
      },
      {
        key: 'checkIn',
        header: 'Entrada',
        kind: 'date',
        required: true,
        help: DATE_HELP,
        example: '',
        width: 14,
      },
      {
        key: 'checkOut',
        header: 'Salida',
        kind: 'date',
        required: true,
        help: DATE_HELP,
        example: '',
        width: 14,
      },
      {
        key: 'board',
        header: 'Régimen',
        kind: 'text',
        help: 'Opcional. Por ejemplo "Desayuno".',
        example: '',
        width: 14,
      },
    ],
  },
  {
    key: 'transfers',
    name: 'Traslados',
    help: 'Opcional. Un traslado por fila.',
    columns: [
      CODE,
      {
        key: 'transfer',
        header: 'Traslado',
        kind: 'text',
        required: true,
        help: 'Descripción del traslado.',
        example: 'Aeropuerto - puerto de Miami',
        width: 36,
      },
    ],
  },
  {
    key: 'inclusions',
    name: 'Incluye',
    help: 'Opcional. Si el crucero trae filas aquí, reemplazan los ítems habituales de la naviera. Los ítems que no existan se crean.',
    columns: [
      CODE,
      {
        key: 'kind',
        header: 'Tipo',
        kind: 'choice',
        required: true,
        choices: [
          { label: 'Incluye', value: 'INCLUDED', aliases: ['incluido', 'si'] },
          { label: 'No incluye', value: 'EXCLUDED', aliases: ['no incluido', 'no'] },
        ],
        help: 'Incluye o No incluye.',
        example: 'Incluye',
        width: 12,
      },
      {
        key: 'item',
        header: 'Ítem',
        kind: 'text',
        required: true,
        help: 'Texto del ítem (por ejemplo "Pensión completa").',
        example: 'Pensión completa',
        width: 30,
      },
      {
        key: 'detail',
        header: 'Detalle',
        kind: 'text',
        help: 'Opcional.',
        example: '',
        width: 24,
      },
    ],
  },
  {
    key: 'cancellation',
    name: 'Cancelación',
    help: 'Opcional. Si el crucero trae filas aquí, reemplazan la política de la naviera. Los tramos van seguidos desde el día 0, sin huecos, y el último queda abierto ("Hasta" vacío). Si el folleto termina en un tramo cerrado (por ejemplo 61 a 90 días), agrega uno más desde el día siguiente (91), con "Hasta" vacío y valor 0. Si el folleto no trae la política completa, deja la hoja vacía.',
    columns: [
      CODE,
      {
        key: 'daysFrom',
        header: 'Desde (días antes)',
        kind: 'integer',
        required: true,
        help: 'Días antes del zarpe donde empieza el tramo (por ejemplo 0).',
        example: '0',
        width: 12,
      },
      {
        key: 'daysTo',
        header: 'Hasta (días antes)',
        kind: 'integer',
        help: 'Vacío = "o más". El último tramo siempre va vacío.',
        example: '30',
        width: 12,
      },
      {
        key: 'penaltyType',
        header: 'Tipo de penalidad',
        kind: 'choice',
        required: true,
        choices: [
          {
            label: 'Porcentaje del total',
            value: 'PERCENT_OF_TOTAL',
            aliases: ['porcentaje', '%'],
          },
          {
            label: 'USD por pasajero',
            value: 'FIXED_USD_PER_PASSENGER',
            aliases: ['usd', 'monto fijo', 'fijo'],
          },
        ],
        help: 'Porcentaje del total o USD por pasajero.',
        example: 'Porcentaje del total',
        width: 20,
      },
      {
        key: 'penaltyValue',
        header: 'Valor',
        kind: 'money',
        required: true,
        help: 'Número: 100 (por ciento) o 250 (USD).',
        example: '100',
        width: 10,
      },
    ],
  },
  {
    key: 'extras',
    name: 'Adicionales',
    help: 'Opcional. Servicios que se venden aparte.',
    columns: [
      CODE,
      {
        key: 'name',
        header: 'Nombre',
        kind: 'text',
        required: true,
        help: 'Nombre del adicional.',
        example: 'Paquete de bebidas',
        width: 24,
      },
      {
        key: 'description',
        header: 'Descripción',
        kind: 'text',
        help: 'Opcional.',
        example: '',
        width: 30,
      },
      {
        key: 'price',
        header: 'Precio (USD)',
        kind: 'money',
        help: `Opcional. ${MONEY_HELP}`,
        example: '',
        width: 12,
      },
      {
        key: 'variant',
        header: 'Variante',
        kind: 'text',
        help: 'Opcional. Una variante de la hoja "Tarifas".',
        example: '',
        width: 14,
      },
    ],
  },
];

export const importSheet = (key: ImportSheetKey): ImportSheet =>
  IMPORT_SHEETS.find((sheet) => sheet.key === key)!;

/**
 * Texto para pegarle a una IA junto con el PDF del crucero: así arma el Excel con esta plantilla.
 */
export const IMPORT_AI_PROMPT = [
  'Te adjunto el folleto (PDF) de uno o varios cruceros y una plantilla de Excel.',
  'Llena la plantilla con los datos del PDF sin cambiar los nombres de las hojas ni de las columnas.',
  'Reglas:',
  '- Una fila por crucero en "Cruceros"; las demás hojas se unen por la columna "Código".',
  '- El código va en minúsculas, con números y guiones (ej. caribe-msc-meraviglia-2027).',
  '- Fechas en formato AAAA-MM-DD; horas en HH:MM (24 horas); montos en USD sin símbolo, con punto decimal.',
  '- Usa exactamente los valores permitidos de las columnas con opciones (por ejemplo "Puerto" o "Navegación").',
  '- Escribe el país de los puertos con su código de 2 letras (US, IT, ES…).',
  '- Política de cancelación: tramos seguidos desde el día 0 y el último con "Hasta" vacío. Si el PDF termina en un tramo cerrado (por ejemplo 61 a 90 días), agrega una fila desde el día siguiente con "Hasta" vacío y valor 0. Si el PDF no trae la política o trae tramos sueltos que no empiezan en el día 0, deja la hoja "Cancelación" vacía.',
  '- Itinerario: el día 1 (embarque) no lleva hora de llegada y el último día (desembarque) no lleva hora de salida.',
  '- Si un dato no aparece en el PDF, deja la celda vacía. No inventes precios ni fechas.',
  '- No incluyas imágenes: las fotos se suben después en el panel.',
].join('\n');
