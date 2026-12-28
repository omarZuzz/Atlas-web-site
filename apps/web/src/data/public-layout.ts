/**
 * Copy del header, el menú "Destinos" y el footer del sitio público (frames "index pc", "menu" y
 * "Ficha de producto" del Figma). Los destinos y meses del menú vienen de la API (D-77).
 * Un enlace sin `href` aún no tiene página: se muestra como texto. TODO(contenido): URLs reales.
 */

export interface LayoutLink {
  label: string;
  href?: string;
}

export const contact = {
  phone: '+56 9 8321 8980',
  phoneHref: 'tel:+56983218980',
  bookingDomain: 'atlastravel.e-agencias.com',
  bookingUrl: 'https://atlastravel.e-agencias.com',
  /** D-95 · Burbuja flotante: chat con el mensaje de cotización ya escrito (enlace entregado por Atlas). */
  whatsappUrl:
    'https://api.whatsapp.com/send/?phone=56983218980&text=Hola%21+%EF%BF%BD%0AQuiero+cotizar+un+viaje+%EF%BF%BD%EF%BF%BD%0A%0AMi+destino+ideal+es%3A%0AFecha+aproximada%3A%0ACantidad+de+personas%3A%0A%0A%5Bref%3AWC6F3FVTZ6%5D&type=phone_number&app_absent=0',
  whatsappLabel: 'Escríbenos por WhatsApp (se abre en una pestaña nueva)',
} as const;

/** TODO(contenido): perfiles reales de Atlas Travel. */
export const socialLinks: readonly { name: string; icon: string; href?: string }[] = [
  { name: 'Instagram', icon: '/icons/social-instagram.svg' },
  { name: 'Facebook', icon: '/icons/social-facebook.svg' },
  { name: 'TikTok', icon: '/icons/social-tiktok.svg' },
];

/** D-92 · Franja fija que aparece al bajar y lleva al motor de reservas. */
export const bookingBarCopy = {
  title: 'Reserva tu viaje en línea, tú mismo y al instante',
  short: 'Reserva en línea al instante',
  cta: 'Comprar ahora',
} as const;

export const headerCopy = {
  logoAlt: 'Atlas Travel',
  homeLabel: 'Atlas Travel, ir al inicio',
  /** Barra superior del inicio. */
  announcement: { before: 'Distribuidor Oficial Autorizado', brand: 'Palace Resort' },
  /** Barra superior de las páginas internas. */
  quickQuote: { before: 'Cotiza tu viaje a un solo', highlight: 'clic' },
  register: 'Regístrate',
  navLabel: 'Principal',
  destinations: 'Destinos',
  /** El buscador lleva a `/buscar`. */
  search: 'Buscar cruceros',
  searchLabel: 'Buscar viajes',
  /** Botón del inicio y de las páginas internas. TODO(contenido): formulario de cotización. */
  homeCta: { label: 'Cotizar viaje', href: '/buscar' },
  pageCta: { label: 'Asesor', href: contact.phoneHref },
  openMenu: 'Abrir menú',
  closeMenu: 'Cerrar menú',
} as const;

/** "Destinos" abre el menú; el resto son anclas del inicio. */
export const headerNav: readonly LayoutLink[] = [
  { label: 'Servicios', href: '/#servicios' },
  { label: headerCopy.destinations },
  { label: 'Nosotros', href: '/#nosotros' },
  { label: 'Contacto', href: '#contacto' },
];

/** Menú "Destinos". Cada pestaña muestra lo que hay a la venta (D-77). */
export const megaMenuCopy = {
  sidebarTitle: 'Explorar colecciones',
  tabs: {
    regions: {
      title: 'Por destino',
      description: 'Regiones con cruceros a la venta',
      heading: 'Destinos - Especiales de Atlas Travel',
    },
    months: {
      title: 'Por mes',
      description: 'Elige el mes de tu zarpe',
      heading: 'Por mes - Especiales de Atlas Travel',
    },
  },
  searchTab: { title: 'Buscador de viajes', description: 'Salidas garantizadas', href: '/buscar' },
  packageCount: (count: number) => (count === 1 ? '1 crucero' : `${count} cruceros`),
  empty: 'Pronto tendremos nuevos cruceros a la venta.',
  catalog: {
    title: 'Catálogo en Tiempo Real',
    text: 'Accede al inventario completo de bloqueos Tu Destino y reserva online.',
    link: 'Ir al catálogo completo',
  },
} as const;

export const footerCopy = {
  logoAlt: 'Atlas Travel',
  about:
    'Agencia de viajes chilena especializada en experiencias a medida, bloqueos confirmados junto a nuestro operador mayorista.',
  legal: (year: number) =>
    `© ${year} Atlas Travel Chile (atlastravel.cl). Todos los derechos reservados.`,
  connectedWith: 'Conectado con',
} as const;

export const footerColumns: readonly { title: string; links: readonly LayoutLink[] }[] = [
  {
    title: 'Catálogo Tu Destino',
    links: [
      { label: 'Paquetes turísticos', href: '/buscar' },
      { label: 'Escapadas de fin de semana' },
      { label: 'Destinos nacionales' },
      { label: 'Viajes internacionales' },
      { label: 'Bloqueos confirmados' },
    ],
  },
  {
    title: 'Autogestión & Soporte',
    links: [
      { label: 'Mi cuenta' },
      { label: 'Mis reservas y ayudas' },
      { label: 'FAQs' },
      { label: 'Contactar a un asesor', href: contact.phoneHref },
      { label: 'Términos y condiciones' },
    ],
  },
  {
    title: 'Respaldo & Pagos',
    links: [
      { label: 'Métodos de pago' },
      { label: 'Garantías de viaje y asistencia' },
      { label: 'Políticas de cancelación' },
    ],
  },
];
