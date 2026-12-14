/**
 * Copy del inicio (frame "index pc" del Figma). Los cruceros, regiones y navieras vienen de la
 * API (D-77, D-80); aquí solo hay textos fijos e imágenes de marca.
 */

const plural = (n: number, singular: string, pluralForm: string) =>
  `${n} ${n === 1 ? singular : pluralForm}`;

export const homeCopy = {
  emptyPackages: 'Pronto tendremos nuevos cruceros a la venta.',
  carousel: { prev: 'Anterior', next: 'Siguiente' },
} as const;

export const heroCopy = {
  /** Foto de respaldo cuando la región no tiene portada o no hay cruceros publicados. */
  fallbackImage: '/images/hero-punta-cana.webp',
  fallback: { eyebrow: 'Cruceros con cupos confirmados', title: 'Atlas Travel' },
  eyebrow: (count: number) => `${plural(count, 'crucero', 'cruceros')} a la venta`,
  cta: 'Ver cruceros',
  starsTitle: 'Destinos estrella',
  starsLabel: 'Elegir destino',
  selectRegion: (name: string) => `Ver ${name}`,
} as const;

export const servicesCopy = {
  tab: { strong: 'Compra en línea:', text: 'Arma tu viaje a tu medida' },
  label: 'Servicios en línea',
  /** Todos llevan al motor de reservas (atlastravel.e-agencias.com). */
  categories: [
    { label: 'Alojamientos', icon: '/icons/cat-alojamientos.svg' },
    { label: 'Vuelos', icon: '/icons/cat-vuelos.svg' },
    { label: 'Paquetes', icon: '/icons/cat-paquetes.svg' },
    { label: 'Autos', icon: '/icons/cat-autos.svg' },
    { label: 'Actividades', icon: '/icons/cat-actividades.svg' },
    { label: 'Traslados', icon: '/icons/cat-traslados.svg' },
    { label: 'Asistencias', icon: '/icons/cat-asistencias.svg' },
    { label: 'Disney', icon: '/icons/cat-disney.svg' },
    { label: 'Universal', icon: '/icons/cat-universal.svg' },
    { label: 'Xcaret', icon: '/icons/cat-xcaret.svg' },
    { label: 'Rentas', icon: '/icons/cat-rentas.svg' },
  ],
  newTab: '(se abre en una pestaña nueva)',
  assurances: {
    confirmation: 'Confirmación inmediata vía',
    blocks: 'Bloqueos aéreos garantizados',
  },
} as const;

export const packageCardCopy = {
  duration: (days: number, nights: number) =>
    `${plural(days, 'día', 'días')} / ${plural(nights, 'noche', 'noches')}`,
  from: 'Desde',
  perPerson: 'Por persona',
  noPrice: 'Consultar',
  book: 'Reservar',
  bookLabel: (title: string) => `Reservar ${title}`,
} as const;

export const monthlyOffersCopy = {
  eyebrow: 'Cupos Confirmados',
  title: 'Ofertas únicas del mes',
  note: 'Cupos Confirmados • Proveedor Mayorista',
  filterLabel: 'Filtrar por destino',
  all: 'Todos',
  allTitle: 'Próximas salidas',
} as const;

export const signatureCopy = {
  label: 'Atlas Signature',
  atlas: 'Atlas',
  signature: 'Signature',
  image: '/images/atlas-signature-banner.webp',
  pillar: (n: number) => `Pilar ${n}`,
  pillars: [
    {
      title: 'Experiencias Curadas:',
      text: 'Alianzas con las marcas, hoteles y navieras más prestigiosas del mundo.',
    },
    {
      title: 'Ejecución Impecable:',
      text: 'Diseño, detalle y atención personalizada en cada etapa de tu viaje.',
    },
    {
      title: 'Privacidad & Confort:',
      text: 'Un filtro exigente que asegura exclusividad y excelencia garantizada.',
    },
  ],
} as const;

export const luxuryCopy = {
  title: 'La expresión más refinada de viajar',
  text: 'Atlas Signature reúne una selección exclusiva de experiencias de lujo y ultra lujo, diseñadas meticulosamente para quienes buscan trascender el itinerario común. Priorizamos la calidad sobre la cantidad, el servicio sobre la improvisación y la experiencia sobre el precio.',
  claim: 'No es un catálogo. Es un filtro de experiencias.',
  filterLabel: 'Filtrar por naviera',
  all: 'Todas',
  allTitle: 'Los mejores planes de lujo',
} as const;

export const partnersCopy = {
  eyebrow: 'Las marcas que respaldan nuestra calidad',
  title: 'Algunos de nuestros partners',
  logos: [
    { name: 'Scenic', src: '/images/partner-scenic.webp' },
    { name: 'Explora Journeys', src: '/images/partner-explora.webp' },
    { name: 'Palladium Hotel Group', src: '/images/partner-palladium.webp' },
    { name: 'RIU Hotels & Resorts', src: '/images/partner-riu.webp' },
    { name: 'Emerald Cruises', src: '/images/partner-emerald.webp' },
  ],
  cruiseLinesTitle: 'Cultura de lujo',
  cruiseLinesSubtitle: 'Navieras líderes y cruceros de expedición con bloqueos exclusivos',
  departures: (n: number) => plural(n, 'salida', 'salidas'),
  from: (price: string) => `Desde ${price}`,
  seeAll: { label: 'Ver todos', href: '/buscar' },
} as const;

export const newsletterCopy = {
  image: '/images/newsletter-beach.webp',
  eyebrow: 'Club privado de viajeros Atlas',
  title: 'Las últimas ideas en viajes inolvidables',
  text: {
    before: 'Recibe antes que nadie los bloqueos con descuento de ',
    brand: 'Tu Destino',
    after: ', guías de autor y preventas exclusivas.',
  },
  name: 'Tu nombre completo',
  email: 'Tu correo electrónico',
  consent: 'Acepto la política de privacidad y recibir ofertas exclusivas de Atlas Travel.',
  submit: 'Suscribirse',
  /** TODO(contenido): no hay dónde guardar los suscriptores todavía (D-80). */
  pending: (phone: string) =>
    `El club todavía no está abierto. Mientras tanto, te contamos las ofertas por teléfono: ${phone}.`,
} as const;

export const certificationsCopy = {
  titleGold: 'Nuestras alianzas',
  titleRest: 'y certificaciones',
  text: 'Nos enorgullecemos de ser miembros activos y certificados de las principales organizaciones comerciales de Chile.',
  logos: [
    {
      src: '/images/cert-ccs.webp',
      alt: 'Cámara de Comercio de Santiago, Confianza eCommerce',
      width: 250,
      height: 252,
    },
  ],
} as const;

export const storyCopy = {
  eyebrow: 'Los destinos imperdibles de lujo',
  title: 'Diseña tu próxima historia',
  tabsLabel: 'Elegir cómo explorar',
  /** "Por tipo de viajero", "Más populares" y "En tendencia" quedan para otro release (D-77). */
  tabs: { regions: 'Por destino', months: 'Por mes del año' },
  monthsLabel: 'Mes de zarpe',
  regionsLabel: 'Destinos',
  count: (n: number) => plural(n, 'crucero', 'cruceros'),
  selectRegion: (name: string) => `Ver cruceros en ${name}`,
  explore: 'Explorar planes',
  resultsTitle: (region: string, month: string | null) =>
    month ? `Cruceros por ${region} en ${month}` : `Cruceros por ${region}`,
  seeAll: 'Ver todos en el buscador',
  emptyMonth: 'No hay cruceros a la venta para ese mes. Prueba con otro.',
} as const;
