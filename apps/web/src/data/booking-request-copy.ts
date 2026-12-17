import type { BookingDocuments, BookingRequestStatus, BookingTravelerType } from '@atlas/shared';

const plural = (n: number, singular: string, pluralForm: string) =>
  `${n} ${n === 1 ? singular : pluralForm}`;

export const bookingDocumentLabels: Record<BookingDocuments, string> = {
  US_VISA: 'Tengo visa americana vigente',
  PASSPORT_ONLY: 'Solo tengo pasaporte',
  US_VISA_AND_PASSPORT: 'Tengo visa americana y pasaporte vigentes',
  NONE: 'No tengo visa ni pasaporte',
  NOT_SURE: 'No estoy seguro',
};

export const bookingTravelerLabels: Record<BookingTravelerType, string> = {
  NEW: 'Soy pasajero nuevo',
  FREQUENT: 'Soy pasajero frecuente',
  TRAVEL_AGENT: 'Soy agente de viajes',
};

export const passengersLabel = (adults: number, minors: number) =>
  minors > 0
    ? `${plural(adults, 'adulto', 'adultos')} y ${plural(minors, 'menor', 'menores')}`
    : plural(adults, 'adulto', 'adultos');

/** D-93 · Ventana de pre-reserva de la ficha del crucero. */
export const bookingFormCopy = {
  title: 'Inicia la pre-reserva de tu crucero',
  intro: 'Te confirmamos disponibilidad y costos totales del día.',
  close: 'Cerrar',
  summary: (port: string, nights: number) =>
    `Sale de ${port} · ${plural(nights, 'noche', 'noches')}`,
  cabin: 'Cabina',
  cabinPending: 'Por confirmar con tu asesor',
  adults: 'Adultos',
  minors: 'Menores',
  documents: '¿Qué documentos tienes?',
  documentsHint: 'Así te decimos de una si necesitas trámites o si puedes viajar sin visa.',
  traveler: '¿Has viajado antes con nosotros?',
  choose: 'Elige una opción',
  fullName: 'Nombre y apellido',
  email: 'Correo electrónico',
  phone: 'WhatsApp o teléfono',
  consent: 'Acepto las cláusulas de consentimiento web y la política de privacidad.',
  consentLink: 'Ver aquí',
  /** TODO(contenido): página de la política de privacidad. */
  privacyUrl: null as string | null,
  privacyPending: 'La política de privacidad estará disponible pronto.',
  submit: 'Enviar a asesor comercial',
  sending: 'Enviando…',
  /** TODO(contenido): texto definitivo de Atlas. */
  footer:
    'Una vez recibamos esta información de pre-reserva, un asesor comercial te contactará para confirmar la disponibilidad, el valor final y los pasos para completar tu reserva.',
  successTitle: '¡Recibimos tu solicitud!',
  successBody: (name: string) =>
    `Gracias, ${name}. Un asesor comercial te contactará pronto para continuar con tu pre-reserva.`,
  successClose: 'Volver a la ficha',
  errors: {
    fullName: 'Escribe tu nombre y apellido.',
    email: 'Revisa el formato del correo.',
    phone: 'Revisa el número de WhatsApp o teléfono.',
    documents: 'Elige qué documentos tienes.',
    traveler: 'Cuéntanos si has viajado antes con nosotros.',
    cabin: 'Elige una cabina.',
    consent: 'Debes aceptar la política de privacidad.',
    generic: 'No pudimos enviar tu solicitud. Intenta de nuevo en unos minutos.',
    network: 'No hay conexión. Revisa tu internet e intenta de nuevo.',
    rateLimit: 'Recibimos varias solicitudes seguidas. Intenta de nuevo en unos minutos.',
  },
} as const;

/** D-93 · Bandeja de solicitudes de pre-reserva en el panel. */
export const bookingAdminCopy = {
  metaTitle: 'Pre-reservas',
  eyebrow: 'Sitio público',
  title: 'Solicitudes de pre-reserva',
  intro: 'Personas que pidieron reservar una salida desde la ficha del crucero.',
  tabsLabel: 'Estado de la solicitud',
  tabs: {
    ALL: 'Todas',
    NEW: 'Nuevas',
    CONTACTED: 'Contactadas',
    CLOSED: 'Cerradas',
    DISCARDED: 'Descartadas',
  } satisfies Record<BookingRequestStatus | 'ALL', string>,
  tabCount: (label: string, count: number) => `${label} (${count})`,
  statuses: {
    NEW: 'Nueva',
    CONTACTED: 'Contactada',
    CLOSED: 'Cerrada',
    DISCARDED: 'Descartada',
  } satisfies Record<BookingRequestStatus, string>,
  search: 'Buscar',
  searchPlaceholder: 'Nombre o correo…',
  searchSubmit: 'Buscar',
  clearSearch: 'Limpiar',
  columns: {
    date: 'Fecha',
    name: 'Nombre',
    contact: 'Contacto',
    package: 'Paquete',
    detail: 'Detalle',
    status: 'Estado',
    actions: 'Acciones',
  },
  detailSummary: (departure: string, cabin: string | null, passengers: string) =>
    [departure, cabin, passengers].filter(Boolean).join(' · '),
  view: 'Ver solicitud',
  viewLabel: (name: string) => `Ver la solicitud de ${name}`,
  empty: 'Todavía no hay solicitudes de pre-reserva.',
  noMatches: 'No hay solicitudes con estos filtros.',
  previous: 'Anterior',
  next: 'Siguiente',
  page: (page: number, total: number) => `Página ${page} de ${total}`,
  dialog: {
    title: 'Solicitud de pre-reserva',
    received: (date: string) => `Recibida el ${date}`,
    person: 'Persona',
    trip: 'Viaje solicitado',
    fullName: 'Nombre',
    email: 'Correo',
    phone: 'WhatsApp o teléfono',
    whatsapp: 'Escribir por WhatsApp',
    traveler: 'Ha viajado con nosotros',
    documents: 'Documentos',
    package: 'Paquete',
    packageDeleted: '(el paquete ya no existe)',
    openPackage: 'Ver ficha pública',
    departure: 'Salida',
    departureRange: (from: string, to: string) => `${from} al ${to}`,
    port: 'Puerto de salida',
    nights: 'Noches',
    cabin: 'Cabina',
    cabinPending: 'Por confirmar',
    passengers: 'Pasajeros',
    consent: 'Aceptó la política de privacidad',
    status: 'Estado',
    saveStatus: 'Guardar estado',
    saving: 'Guardando…',
    saved: 'Estado actualizado.',
    close: 'Cerrar',
  },
} as const;
