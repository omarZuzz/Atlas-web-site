import { BUSINESS_TIME_ZONE } from '@atlas/shared';
import type { PackageStatus } from '../domain/package-status.js';

/** Nombre de cada estado en pantalla (D-17). */
export const PACKAGE_STATUS_LABELS: Record<PackageStatus, string> = {
  DRAFT: 'Inactivo',
  PENDING_REVIEW: 'Pendiente',
  REJECTED: 'Rechazado',
  PUBLISHED: 'Publicado',
  EXPIRED: 'Vencido',
  TRASHED: 'Papelera',
};

/** Mensajes al usuario del módulo packages (español de Chile). */
export const PACKAGE_MESSAGES = {
  notFound: 'El paquete no existe.',
  createdRangeInverted: 'La fecha de creación "desde" no puede ser posterior a "hasta".',
  sameStatus: (status: PackageStatus) =>
    `El paquete ya está en estado «${PACKAGE_STATUS_LABELS[status]}».`,
  transitionNotAllowed: (from: PackageStatus, to: PackageStatus) =>
    `No se puede pasar un paquete de «${PACKAGE_STATUS_LABELS[from]}» a «${PACKAGE_STATUS_LABELS[to]}».`,
  systemOnly: 'Este cambio de estado lo hace solo el sistema.',
  forbidden: 'No tienes permiso para esta acción.',
  reasonRequired: 'Indica el motivo del cambio.',
  deadlineRequired: 'Falta la fecha límite de venta: es obligatoria para publicar.',
  deadlinePast: 'La fecha límite de venta ya pasó: indica una fecha futura para publicar.',
  conflict: 'El paquete cambió mientras trabajabas en él. Recarga la página e intenta nuevamente.',
} as const;

/** Motivo que se guarda cuando el Sistema vence un paquete (HU-CRU-31 · criterio 5). */
/** HU-CRU-30 · criterio 3: motivo con que el Sistema publica un programado. */
export const SCHEDULED_PUBLISH_REASON = 'Publicación programada';

export const SYSTEM_EXPIRED_REASONS = {
  DEADLINE_REACHED: 'Fecha límite cumplida',
  NO_ACTIVE_DEPARTURES: 'Sin salidas activas',
} as const;

/** HU-CRU-10 · Datos generales. */
export const PACKAGE_GENERAL_MESSAGES = {
  shipNotFound: 'El barco elegido ya no existe. Elige otro.',
  shipNotSelectable:
    'El barco elegido no se puede usar: está inactivo, su naviera está inactiva o no tiene categorías de cabina activas.',
  shipChangeWithFares:
    'El paquete ya tiene tarifas con las cabinas de su barco. Quítalas en el paso 2 antes de cambiar el barco.',
  regionNotFound: 'La región elegida ya no existe. Elige otra.',
  regionInactive: 'La región elegida está inactiva. Elige otra.',
  portNotFound: 'El puerto de salida elegido ya no existe. Elige otro.',
  portInactive: 'El puerto de salida elegido está inactivo. Elige otro.',
  eventNotFound: 'El evento especial elegido ya no existe. Elige otro.',
  eventNotSelectable: 'El evento especial elegido está inactivo o vencido. Elige otro.',
  duration: (days: number, nights: number) =>
    `La duración no es válida: ${days} día(s) y ${nights} noche(s). Las noches no pueden superar los días.`,
  slugInvalid: 'El slug solo admite minúsculas, números y guiones (por ejemplo, caribe-y-bahamas).',
  slugTaken: (suggestion: string) =>
    `Ese slug ya lo usa otro paquete. Puedes usar «${suggestion}».`,
  descriptionTooLong: (max: number, length: number) =>
    `La descripción admite hasta ${max.toLocaleString('es-CL')} caracteres; tiene ${length.toLocaleString('es-CL')}.`,
  badgesTooMany: (max: number, count: number) =>
    `Las etiquetas admiten hasta ${max}; hay ${count}.`,
  badgeDuplicated: (label: string) => `La etiqueta «${label}» está repetida.`,
  coverNotFound: 'La imagen de portada ya no está en la biblioteca. Elige otra.',
  coverProfile: 'La portada debe ser una foto JPG, PNG o WEBP.',
  pdfNotFound: 'El PDF ya no está en la biblioteca. Elige otro.',
  pdfProfile: 'El programa debe ser un PDF de hasta 10 MB.',
  pdfBoth: 'Elige un PDF de la biblioteca o pega un enlace, no los dos.',
} as const;

const date = (value: string) => value.split('-').reverse().join('-');

/** HU-CRU-11 y HU-CRU-12 · Paso 2: modalidad y salidas. Las filas se cuentan desde 1. */
export const PACKAGE_DEPARTURE_MESSAGES = {
  singleOnlyOne: (count: number) =>
    `Con fecha única se admite una sola salida; hay ${count}. Cambia a varias salidas o deja solo una.`,
  tooMany: (max: number, count: number) => `Se admiten hasta ${max} salidas; hay ${count}.`,
  duplicated: (value: string, first: number, second: number) =>
    `La fecha ${date(value)} está repetida en las filas ${first} y ${second}.`,
  past: (row: number, value: string) =>
    `La salida de la fila ${row} (${date(value)}) ya pasó: indica una fecha futura.`,
  returnBefore: (row: number) => `En la fila ${row}, el regreso no puede ser anterior al zarpe.`,
  expiredManual: (row: number) =>
    `En la fila ${row}, el estado «Vencida» solo lo pone el sistema. Elige Activa o Agotada.`,
  notFound: (row: number) => `La salida de la fila ${row} ya no existe. Recarga la página.`,
  saleClosesAfter: (row: number) =>
    `En la fila ${row}, el cierre de venta no puede ser posterior al zarpe.`,
  faresWithoutDeparture: (count: number) =>
    `Hay ${count} tarifa(s) para todas las salidas. Asígnales una salida en la tabla de tarifas antes de activar «Tarifas por salida».`,
} as const;

/** HU-CRU-13 · Tarifas por cabina. */
export const PACKAGE_FARE_MESSAGES = {
  tooMany: (max: number, count: number) => `Se admiten hasta ${max} tarifas; hay ${count}.`,
  category: (row: number) =>
    `La categoría de la fila ${row} no es una categoría activa del barco del paquete.`,
  departure: (row: number) => `La salida de la fila ${row} no es de este paquete.`,
  departureRequired: (row: number) =>
    `En la fila ${row}, elige la salida: el paquete tiene tarifas por salida.`,
  previousPrice: (row: number) => `El precio anterior debe ser mayor que el actual (fila ${row}).`,
  duplicated: (first: number, second: number) =>
    `Las filas ${first} y ${second} están duplicadas: misma categoría, variante y salida.`,
} as const;

/** HU-CRU-15 · Paso 3: itinerario. Los días se cuentan desde 1. */
export const PACKAGE_ITINERARY_MESSAGES = {
  tooMany: (max: number, count: number) => `El itinerario admite hasta ${max} días; hay ${count}.`,
  portRequired: (day: number) => `Día ${day}: elige el puerto.`,
  portNotFound: (day: number) => `Día ${day}: el puerto elegido ya no existe. Elige otro.`,
  portInactive: (day: number) => `Día ${day}: el puerto elegido está inactivo. Elige otro.`,
  seaWithPort: (day: number) =>
    `Día ${day}: un día de navegación no lleva puerto, horas ni imagen.`,
  firstDayArrival: 'Día 1: el primer día no lleva hora de llegada (es el embarque).',
  lastDayDeparture: (day: number) =>
    `Día ${day}: el último día no lleva hora de salida (es el desembarque).`,
  departureBeforeArrival: (day: number) =>
    `Día ${day}: la hora de salida debe ser posterior a la de llegada.`,
  imageNotFound: (count: number) =>
    `${count} imagen(es) del itinerario ya no están en la biblioteca. Elige otras.`,
  imageProfile: (count: number) =>
    `${count} imagen(es) del itinerario no son fotos JPG, PNG o WEBP.`,
} as const;

/** HU-CRU-17 · Paso 4: hotel (D-56). */
export const PACKAGE_TRAVEL_MESSAGES = {
  hotelDeparture: (row: number) => `Hotel ${row}: la salida elegida no es de este paquete.`,
  hotelDates: (row: number) =>
    `Hotel ${row}: la fecha de salida del hotel debe ser posterior a la de entrada.`,
  flightTypeRepeated: 'Se admite un solo vuelo de ida y uno de regreso.',
  mapNotFound: (count: number) =>
    `${count} mapa(s) de la ruta ya no están en la biblioteca. Elige otro.`,
  mapProfile: (count: number) =>
    `${count} mapa(s) de la ruta no son JPG, PNG, WEBP o SVG de hasta 8 MB.`,
} as const;

export const PACKAGE_CONTENT_MESSAGES = {
  inclusionRepeated: (label: string) =>
    `«${label}» está dos veces: un ítem va en Incluye o en No incluye, no en las dos.`,
  inclusionNotFound: 'Uno de los ítems ya no existe. Recarga la página.',
  inclusionInactive: (label: string) =>
    `«${label}» está desactivado en el catálogo: no se puede agregar.`,
  highlightsTooMany: (max: number, count: number) =>
    `Hay ${count} tarjetas: el máximo es ${max}. Quita ${count - max}.`,
  highlightRepeated: 'La misma tarjeta está dos veces.',
  highlightNotFound: 'Una de las tarjetas ya no existe. Recarga la página.',
  conditionsTooLong: (max: number, length: number) =>
    `Las condiciones tienen ${length} caracteres: el máximo es ${max}.`,
  tiers: (detail: string) => `Política de cancelación: ${detail}`,
  extraVariant: (n: number) =>
    `Adicional ${n}: la variante ligada ya no existe en las tarifas del paquete.`,
} as const;

const dmy = (date: string) => date.split('-').reverse().join('/');

const SANTIAGO_DATE_TIME = new Intl.DateTimeFormat('es-CL', {
  timeZone: BUSINESS_TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
/** "05-01-2027, 23:59" en hora de Santiago. */
export const formatSantiagoDateTime = (date: Date): string => SANTIAGO_DATE_TIME.format(date);

/** D-63 · Faltantes para publicar, con la cifra o fecha concreta cuando la hay. */
export const PACKAGE_PUBLISH_MESSAGES = {
  issues: {
    SUMMARY_MISSING: () => 'Falta el resumen del paquete.',
    DESCRIPTION_MISSING: () => 'Falta la descripción general del paquete.',
    NO_SELLABLE_DEPARTURE: () =>
      'Falta al menos una salida activa con zarpe desde hoy y con precio (propio o de tarifas).',
    ITINERARY_MISSING: () => 'Falta el itinerario: agrega al menos un día.',
    ITINERARY_NOT_PORT_TO_PORT: () => 'El itinerario debe empezar y terminar en un día de puerto.',
    CANCELLATION_MISSING: () => 'Faltan los tramos de la política de cancelación.',
    CANCELLATION_INVALID: () =>
      'Los tramos de cancelación tienen huecos o solapes: revísalos en el paso 7.',
    DEADLINE_MISSING: () => 'Falta la fecha límite de venta.',
    DEADLINE_PAST: () => 'La fecha límite de venta ya pasó: indica una fecha futura.',
    DEADLINE_AFTER_LAST_DEPARTURE: (lastDeparture: string | null) =>
      `La fecha límite de venta no puede ser posterior a la última salida (${lastDeparture ? dmy(lastDeparture) : '—'}).`,
  },
  notReady: (count: number) =>
    count === 1
      ? 'Falta 1 cosa para publicar el paquete: revisa la lista en el formulario.'
      : `Faltan ${count} cosas para publicar el paquete: revisa la lista en el formulario.`,
  scheduled: (at: string) =>
    `El paquete tiene publicación programada para el ${at}: se publicará solo a esa hora.`,
  publishFromAfterDeadline: 'La fecha de publicación debe ser anterior a la fecha límite de venta.',
  publishedNeedsDeadline:
    'Un paquete publicado necesita una fecha límite de venta futura: despublícalo antes de quitarla.',
  invalidDateTime: 'Usa fecha y hora válidas (AAAA-MM-DDTHH:mm, hora de Santiago).',
} as const;

/** HU-CRU-27, HU-CRU-28 y HU-CRU-35 · Despublicar, papelera y borrado definitivo. */
export const PACKAGE_LIFECYCLE_MESSAGES = {
  unpublishReasonRequired: 'Indica el motivo para despublicar el paquete.',
  trashTitleMismatch:
    'Escribe el título exacto del paquete para confirmar que lo quieres eliminar.',
  notInTrash: 'El paquete no está en la papelera.',
} as const;

/** HU-CRU-54 · Importar cruceros desde Excel (D-87). */
export const PACKAGE_IMPORT_MESSAGES = {
  missingFile: 'Adjunta el Excel en el campo «file».',
  badMultipart: 'No pudimos leer el archivo enviado. Intenta subirlo de nuevo.',
  tooLarge: (megabytes: string) => `El Excel supera el máximo permitido de ${megabytes}.`,
  missingSheet: (sheet: string) =>
    `Falta la hoja "${sheet}". Descarga la plantilla y úsala sin cambiar los nombres de las hojas.`,
  missingColumn: (sheet: string, column: string) =>
    `La hoja "${sheet}" no tiene la columna "${column}". Usa la plantilla sin cambiar los encabezados.`,
  at: (sheet: string, row: number) => `Hoja "${sheet}", fila ${row}`,
  cell: (sheet: string, row: number, column: string, problem: string) =>
    `Hoja "${sheet}", fila ${row}, columna "${column}": ${problem}`,
  requiredCell: 'falta el dato.',
  noCruises: 'La hoja "Cruceros" no tiene cruceros: agrega al menos una fila.',
  tooManyCruises: (count: number, max: number) =>
    `El Excel trae ${count} cruceros: el máximo es ${max} por archivo. Divídelo en varios archivos.`,
  codeRepeated: (code: string, firstRow: number) =>
    `El código «${code}» se repite en la hoja "Cruceros" (ya está en la fila ${firstRow}).`,
  codeInvalid: (code: string, max: number) =>
    `El código «${code}» solo puede tener minúsculas, números y guiones (máximo ${max} caracteres).`,
  unknownCode: (code: string) => `el código «${code}» no está en la hoja "Cruceros".`,
  departureRepeated: (date: string, firstRow: number) =>
    `la salida del ${date} se repite (ya está en la fila ${firstRow}).`,
  returnBeforeDeparture: 'la fecha de regreso es anterior a la de zarpe.',
  fareDateRequired: 'falta la fecha de zarpe: el crucero tiene "Tarifas por salida" = Sí.',
  fareDateNotExpected:
    'deja vacía la fecha de zarpe o marca "Tarifas por salida" = Sí en la hoja "Cruceros".',
  unknownDeparture: (date: string) => `no hay una salida del ${date} en la hoja "Salidas".`,
  dayOrder: (expected: number, got: number) =>
    `los días deben ir seguidos desde el 1: se esperaba el día ${expected} y viene el ${got}.`,
  portRequired: 'un día de tipo Puerto necesita el puerto.',
  seaWithPort: 'un día de navegación no lleva puerto ni horas.',
  departurePast: (date: string) => `la salida del ${date} ya pasó: solo se cargan salidas futuras.`,
  saleClosesAfter: 'el cierre de venta no puede ser después del zarpe.',
  previousPrice: 'el precio anterior debe ser mayor que el precio del programa.',
  fareRepeated: (first: number) =>
    `la tarifa se repite (misma cabina, variante, ocupación y salida que la fila ${first}).`,
  firstDayArrival: 'el día 1 es el embarque: deja vacía la hora de llegada.',
  lastDayDeparture: 'el último día es el desembarque: deja vacía la hora de salida.',
  departureBeforeArrival: 'la hora de salida debe ser posterior a la de llegada.',
  flightRepeated: 'se admite un solo vuelo de ida y uno de regreso.',
  hotelDates: 'la fecha de salida del hotel debe ser posterior a la de entrada.',
  cancellation: (problems: string) => `Hoja "Cancelación": ${problems}`,
  publishFromAfterDeadline:
    'Hoja "Cruceros": "Publicar desde" debe ser anterior a la "Fecha límite de venta".',
  alreadyExists: (code: string) => `Ya existe un crucero con el código «${code}»: no se modifica.`,
  cruiseLineMissing: (name: string) =>
    `La naviera «${name}» no existe o está inactiva: créala primero en Catálogos → Navieras.`,
  shipMissing: (name: string, line: string) =>
    `El barco «${name}» no existe en ${line}: créalo primero (con sus fotos) en Catálogos → Barcos.`,
  shipInactive: (name: string) =>
    `El barco «${name}» está inactivo: actívalo en Catálogos → Barcos.`,
  shipWithoutCabins: (name: string) =>
    `El barco «${name}» no tiene categorías de cabina activas: agrega tarifas con sus cabinas o créalas en Catálogos → Barcos.`,
  regionMissing: (name: string) => `La región «${name}» no existe o está inactiva.`,
  eventMissing: (name: string) => `El evento «${name}» no existe, está inactivo o ya terminó.`,
  portMissing: (name: string) =>
    `El puerto «${name}» no existe: escribe su país (código de 2 letras) para crearlo.`,
  portCountryInvalid: (name: string, country: string) =>
    `El país «${country}» del puerto «${name}» no es un código de 2 letras válido (US, IT, CL…).`,
  portAmbiguous: (name: string) =>
    `Hay más de un puerto «${name}»: escribe su país (código de 2 letras) para elegir.`,
  portNotAllowed: (name: string) =>
    `El puerto «${name}» no existe y no tienes permiso para crear puertos.`,
  cabinNotAllowed: (name: string, ship: string) =>
    `La cabina «${name}» no existe en ${ship} y no tienes permiso para crear categorías de cabina.`,
  cabinInactive: (name: string, ship: string) =>
    `La cabina «${name}» de ${ship} está inactiva: actívala en Catálogos → Barcos.`,
  itemInactive: (label: string) =>
    `El ítem «${label}» está inactivo: actívalo en Catálogos → Incluye / No incluye.`,
  steps: {
    catalogs: 'Catálogos',
    create: 'Datos generales',
    general: 'Datos generales',
    departures: 'Salidas',
    fares: 'Tarifas',
    itinerary: 'Itinerario',
    travel: 'Vuelos, hoteles y traslados',
    inclusions: 'Incluye',
    terms: 'Condiciones, cancelación y adicionales',
    schedule: 'Fechas de venta y publicación',
  },
  extraVariantMissing: (name: string, variant: string) =>
    `El adicional «${name}» usa la variante «${variant}», que no está en la hoja "Tarifas".`,
  discarded: 'Se descartó el crucero para no dejarlo a medias.',
  unexpected: 'Ocurrió un error inesperado al crearlo.',
} as const;
