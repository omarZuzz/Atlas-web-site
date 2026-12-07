/** Textos de las páginas de ejemplo. TODO(contenido): reemplazar por el copy definitivo. */
export const homeCopy = {
  eyebrow: 'Por el Caribe',
  title: 'Punta Cana',
  intro:
    'Estructura base del sitio público. Las secciones del Figma se migrarán desde legacy/vite-front.',
  ctaSearch: 'Buscar viajes',
  ctaAdmin: 'Ir al panel',
} as const;

export const searchCopy = {
  title: 'Buscar viajes',
  intro: 'Aquí irá el buscador de paquetes y cruceros (destino, fechas, pasajeros).',
  resultsTitle: 'Resultados de ejemplo',
} as const;

export const productCopy = {
  from: 'Desde',
  perPerson: 'Por persona',
  nights: (n: number) => `${n} noches`,
  itinerary: 'Itinerario',
  includes: 'Qué incluye',
  day: (n: number) => `Día ${n}`,
  book: 'Reservar',
} as const;

export const adminCopy = {
  loginTitle: 'Ingresar al panel',
  loginIntro: 'Acceso exclusivo para el equipo de Atlas Travel.',
  emailLabel: 'Correo electrónico',
  passwordLabel: 'Contraseña',
  submit: 'Ingresar',
  loginPending:
    'El inicio de sesión se habilitará cuando el módulo auth de la API esté implementado.',
  dashboardTitle: 'Resumen',
  dashboardIntro: 'Aquí irán los reportes, estadísticas y métricas del sitio.',
  cards: ['Reservas del mes', 'Cotizaciones', 'Paquetes publicados', 'Visitas'],
  noData: 'Sin datos',
} as const;
