/**
 * Copy de la ficha del crucero (frame "Ficha de producto" del Figma, D-82). Los datos del crucero
 * vienen de la API; aquí solo hay textos fijos.
 */

const plural = (n: number, singular: string, pluralForm: string) =>
  `${n} ${n === 1 ? singular : pluralForm}`;
const thousands = new Intl.NumberFormat('es-CL');

export const cruiseCopy = {
  /** Foto de respaldo si el paquete y el barco no tienen portada. */
  fallbackImage: '/images/hero-punta-cana.webp',
  eyebrow: (region: string, cruiseLine: string) => `${region} · ${cruiseLine}`,
  duration: (days: number, nights: number) =>
    `${plural(days, 'día', 'días')} / ${plural(nights, 'noche', 'noches')}`,
  departurePort: (port: string) => `Zarpe desde ${port}`,

  itinerary: {
    title: 'Tu experiencia día a día',
    day: (n: number) => `Día ${String(n).padStart(2, '0')}`,
    /** Pestaña de uno o varios días seguidos en el mismo lugar ("Día 05 - 06"). */
    days: (first: number, last: number) =>
      first === last
        ? `Día ${String(first).padStart(2, '0')}`
        : `Día ${String(first).padStart(2, '0')} - ${String(last).padStart(2, '0')}`,
    tabsLabel: 'Días del itinerario',
    atSea: 'Navegación',
    arrival: 'Llegada',
    departure: 'Salida',
    noTime: '—',
    /** HU-CRU-15 · criterio 6. */
    note: 'Itinerario sujeto a cambios',
    routeMap: 'Mapa de la ruta del crucero',
  },

  gallery: {
    label: 'Fotos del crucero',
    show: (n: number) => `Ver foto ${n}`,
  },

  ship: {
    title: 'Tu barco',
    built: (year: number) => `Construido en ${year}`,
    renovated: (year: number) => `renovado en ${year}`,
    tonnage: (tons: number) => `${thousands.format(tons)} toneladas`,
    passengers: (n: number) => `${thousands.format(n)} pasajeros`,
    spaceRatio: (ratio: number) => `Índice de espacio ${ratio}`,
    /** D-86 */
    cruiseType: { MARITIME: 'Crucero marítimo', RIVER: 'Crucero fluvial' },
  },

  brochure: {
    title: 'Fichas descargables',
    link: 'Descargar el programa completo',
    newTab: '(se abre en una pestaña nueva)',
  },

  quote: {
    title: 'Cotización en tiempo real',
    departuresLabel: 'Fechas de salida',
    departure: 'Fecha de salida',
    range: (from: string, to: string) => `${from} al ${to}`,
    from: 'Desde',
    perPerson: 'Por persona',
    taxes: 'Tasas por pasajero',
    noPrice: 'Consultar',
    select: (date: string) => `Ver tarifas de la salida del ${date}`,
    selected: 'Salida elegida',
    /** Sin motor de reservas por paquete: "Reservar" llama a un asesor (D-82). */
    book: 'Reservar',
    bookLabel: (date: string) => `Reservar la salida del ${date} con un asesor por teléfono`,
  },

  fares: {
    title: 'Tarifas por cabina',
    caption: (date: string) => `Tarifas de la salida del ${date}, en la moneda elegida`,
    cabin: 'Cabina',
    variant: 'Tarifa',
    occupancy: 'Ocupación',
    persons: (n: number) => plural(n, 'persona', 'personas'),
    program: 'Programa por pasajero',
    taxes: 'Impuestos por pasajero',
    total: 'Total por pasajero',
    totalCabin: 'Total cabina',
    guaranteed: 'Garantizada',
    before: 'Antes',
    discount: (percent: number) => `−${percent} %`,
    size: (min: string | null, max: string | null) => {
      if (min && max && min !== max) return `${Number(min)} a ${Number(max)} m²`;
      const value = min ?? max;
      return value ? `${Number(value)} m²` : null;
    },
    noVariant: 'Solo crucero',
    none: 'Consulta las tarifas de esta salida con un asesor.',
  },

  flights: {
    title: 'Itinerario aéreo confirmado',
    OUTBOUND: 'Ida',
    RETURN: 'Regreso',
    arrives: (time: string) => `llega a las ${time}`,
    nextDay: '+1 día',
  },

  hotel: {
    title: 'Hotel y traslados',
    board: (basis: string) => `Régimen: ${basis}`,
    transfers: 'Traslados',
  },

  inclusions: { included: 'Incluye', excluded: 'No incluye' },

  tips: {
    title: 'Propinas de la naviera',
    notIncluded: 'No están incluidas en el precio.',
    prepaid: (value: string) => `Prepago: ${value} por noche`,
    onboard: (value: string) => `A bordo: ${value} por noche`,
  },

  highlights: { title: 'Lo mejor del viaje' },

  extras: { title: 'Adicionales', linkedFare: 'Ver el detalle de la tarifa' },

  conditions: { title: 'Condiciones del programa' },

  cancellation: {
    title: 'Política de cancelación',
    days: 'Días antes del zarpe',
    penalty: 'Penalidad',
    /** HU-CRU-22 · criterio 3. */
    flightNote:
      'Si la reserva incluye vuelo, se cobrará el costo del vuelo según las penalidades de la aerolínea, más los gastos de cancelación de los servicios terrestres.',
  },
} as const;
