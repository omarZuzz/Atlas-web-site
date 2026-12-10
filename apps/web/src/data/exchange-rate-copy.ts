/**
 * Configuración › Tipo de cambio (HU-CRU-40, HU-CRU-41) y montos en CLP (HU-CRU-14).
 * TODO(contenido): validar el copy con Atlas.
 */
export const exchangeRateCopy = {
  metaTitle: 'Tipo de cambio',
  eyebrow: 'Configuración',
  title: 'Tipo de cambio',
  intro:
    'Los precios se cargan en USD. El sitio muestra su equivalente en pesos con el dólar observado, que se actualiza solo cada 30 minutos.',
  history: {
    title: 'Historial de los últimos 90 días',
    intro: 'Cada consulta a la fuente, con su valor o el motivo por el que falló.',
    empty: 'Todavía no hay consultas registradas.',
    columns: {
      fetchedAt: 'Consulta',
      observedAt: 'Fecha del indicador',
      source: 'Fuente',
      rate: 'Valor',
      status: 'Estado',
    },
    valid: 'Válido',
    invalid: 'Error',
    previous: 'Más recientes',
    next: 'Más antiguos',
    page: (page: number, totalPages: number) => `Página ${page} de ${totalPages}`,
  },
  current: {
    title: 'Valor vigente',
    none: 'Todavía no hay un tipo de cambio válido: el sitio muestra los precios solo en USD.',
    perDollar: 'por dólar',
    reference: (date: string) => `Fecha de referencia: ${date}`,
    source: (label: string) => `Fuente: ${label}`,
    manualBadge: 'Valor manual',
    manualHint: 'El valor manual reemplaza al automático en todo el sitio hasta que lo desactives.',
  },
  settings: {
    title: 'Cálculo en pesos',
    intro:
      'Los cambios se aplican de inmediato a todos los precios del sitio, sin editar los paquetes.',
    spreadLabel: 'Margen sobre el dólar (%)',
    spreadHint: 'Entre 0 % y 10 %, con hasta 2 decimales.',
    roundingLegend: 'Redondeo del monto en pesos (siempre hacia arriba)',
    roundings: {
      NONE: 'Sin redondeo (al peso)',
      THOUSAND: 'A mil',
      TEN_THOUSAND: 'A diez mil',
    },
    manualToggle: 'Usar un valor manual en lugar del automático',
    manualLabel: 'Valor manual (CLP por dólar)',
    manualHint: 'Entre $500 y $2.000, con hasta 4 decimales.',
    previewTitle: 'Vista previa',
    preview: (usd: string, clp: string, rate: string) =>
      `Un precio de ${usd} se muestra como ${clp} (dólar a ${rate} más el margen).`,
    previewUnavailable:
      'La vista previa aparece cuando hay un valor válido con qué calcular. Al guardar verás el resultado.',
    errors: {
      spreadPct: {
        required: 'Escribe el margen. Usa 0 si no quieres margen.',
        decimals: 'El margen admite hasta 2 decimales.',
        range: 'El margen debe estar entre 0 % y 10 %.',
      },
      manualRate: {
        required: 'Escribe el valor manual o desactiva la opción.',
        decimals: 'El valor manual admite hasta 4 decimales.',
        range: 'El valor manual debe estar entre $500 y $2.000 por dólar.',
      },
    },
    save: 'Guardar cambios',
    saving: 'Guardando…',
    discard: 'Descartar',
    saved: 'Cambios guardados. Los precios del sitio ya usan la nueva configuración.',
    failed: {
      generic: 'No pudimos guardar los cambios. Inténtalo de nuevo.',
      network: 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.',
      forbidden: 'No tienes permiso para cambiar el tipo de cambio.',
    },
  },
  sources: {
    'mindicador.cl': 'mindicador.cl (Banco Central)',
    'bcentral.cl': 'Banco Central de Chile',
    manual: 'Valor manual',
  } as Record<string, string>,
  errors: {
    forbidden: 'No tienes permiso para ver ni cambiar el tipo de cambio.',
    load: 'No pudimos cargar el tipo de cambio. Recarga la página para intentarlo de nuevo.',
  },
} as const;

export const sourceLabel = (source: string): string => exchangeRateCopy.sources[source] ?? source;

/** Montos en USD con su equivalente en CLP (HU-CRU-14). TODO(contenido): validar con Atlas. */
export const moneyCopy = {
  adminNote: (date: string) => `Tipo de cambio de referencia al ${date}`,
  toggleLabel: 'Moneda de los precios',
  publicNote: (date: string) =>
    `Valor en CLP referencial al ${date}. El cobro se confirma al momento de reservar.`,
} as const;
