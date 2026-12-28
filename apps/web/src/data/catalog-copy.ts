/**
 * Catálogos del módulo de cruceros (EP-CRU-01). TODO(contenido): validar el copy con Atlas.
 */
export const catalogCopy = {
  hub: {
    metaTitle: 'Catálogos',
    eyebrow: 'Catálogos',
    title: 'Catálogos',
    intro:
      'Se cargan una vez y se reutilizan en todos los paquetes. Lo que está en uso no se elimina: se desactiva.',
  },
  filters: {
    searchLabel: 'Buscar',
    searchPlaceholder: 'Nombre o slug',
    statusLabel: 'Estado',
    statuses: { todos: 'Todos', activos: 'Activos', inactivos: 'Inactivos' },
    submit: 'Filtrar',
    clear: 'Limpiar',
  },
  status: { active: 'Activo', inactive: 'Inactivo' },
  pagination: {
    previous: 'Anteriores',
    next: 'Siguientes',
    page: (page: number, totalPages: number) => `Página ${page} de ${Math.max(totalPages, 1)}`,
    total: (count: number) => (count === 1 ? '1 registro' : `${count} registros`),
  },
  actions: {
    column: 'Acciones',
    edit: 'Editar',
    activate: 'Activar',
    deactivate: 'Desactivar',
    delete: 'Eliminar',
    cancel: 'Cancelar',
    editLabel: (name: string) => `Editar ${name}`,
    activateLabel: (name: string) => `Activar ${name}`,
    deactivateLabel: (name: string) => `Desactivar ${name}`,
    deleteLabel: (name: string) => `Eliminar ${name}`,
    confirmDeleteTitle: (name: string) => `¿Eliminar «${name}»?`,
    confirmDeleteBody: 'Esta acción no se puede deshacer.',
    inUseTitle: 'No se puede eliminar',
    inUseHint:
      'Al desactivarlo deja de aparecer en los paquetes nuevos; los existentes no cambian.',
  },
  order: {
    title: 'Cambiar el orden',
    intro: 'Arrastra los elementos o usa las flechas. El orden se usa en los filtros del sitio.',
    up: (name: string) => `Subir ${name}`,
    down: (name: string) => `Bajar ${name}`,
    save: 'Guardar orden',
    saving: 'Guardando…',
    saved: 'Orden guardado.',
    back: 'Volver al listado',
    inactiveSuffix: '(inactiva)',
  },
  form: {
    save: 'Guardar',
    saving: 'Guardando…',
    cancel: 'Cancelar',
    slugHint: (slug: string) =>
      slug ? `Se usará en la URL: ${slug}` : 'Se genera a partir del nombre.',
    errors: {
      required: 'Este campo es obligatorio.',
      tooLong: (max: number) => `Admite hasta ${max} caracteres.`,
      slugInvalid: 'Solo minúsculas, números y guiones (por ejemplo, caribe-y-bahamas).',
      dateOrder: 'La fecha de fin debe ser igual o posterior a la fecha de inicio.',
    },
  },
  errors: {
    forbidden: 'No tienes permiso para administrar los catálogos.',
    notFound: 'No encontramos este registro. Puede que lo hayan eliminado.',
    load: 'No pudimos cargar la información. Recarga la página para intentarlo de nuevo.',
    network: 'No pudimos conectar con el servidor. Revisa tu conexión e intenta nuevamente.',
    generic: 'No pudimos completar la acción. Intenta nuevamente.',
  },
} as const;

/** HU-CRU-09 · Regiones de destino. */
export const regionsCopy = {
  metaTitle: 'Regiones',
  title: 'Regiones',
  intro: 'Las regiones de destino filtran los paquetes en el sitio (Caribe, Mediterráneo…).',
  hubDescription: 'Caribe, Mediterráneo, Sudamérica… y su orden en los filtros.',
  new: 'Nueva región',
  newTitle: 'Nueva región',
  editTitle: (name: string) => `Editar región: ${name}`,
  reorder: 'Cambiar orden',
  empty: 'No hay regiones con este filtro.',
  columns: { name: 'Nombre', slug: 'Slug', status: 'Estado' },
  fields: { name: 'Nombre', slug: 'Slug (opcional)' },
} as const;

/** HU-CRU-09 · Eventos especiales. */
export const eventsCopy = {
  metaTitle: 'Eventos especiales',
  title: 'Eventos especiales',
  intro:
    'Para armar landings como Cyber Day. Un evento vencido deja de ofrecerse en los paquetes nuevos; los que ya lo tienen lo conservan.',
  hubDescription: 'Cyber Day, Black Friday… con su vigencia.',
  new: 'Nuevo evento',
  newTitle: 'Nuevo evento',
  editTitle: (name: string) => `Editar evento: ${name}`,
  empty: 'No hay eventos con este filtro.',
  columns: { name: 'Nombre', slug: 'Slug', validity: 'Vigencia', status: 'Estado' },
  fields: {
    name: 'Nombre',
    slug: 'Slug (opcional)',
    startsOn: 'Desde (opcional)',
    endsOn: 'Hasta (opcional)',
  },
  validityHint: 'Ambos días incluidos, en hora de Chile.',
  noValidity: 'Sin fechas',
  validity: (from: string | null, to: string | null) =>
    from && to ? `${from} al ${to}` : from ? `Desde ${from}` : `Hasta ${to ?? ''}`,
  expired: 'Vencido',
} as const;

/** HU-CRU-01 · Navieras y sus políticas de cancelación. */
export const cruiseLinesCopy = {
  metaTitle: 'Navieras',
  title: 'Navieras',
  intro: 'Cada paquete muestra el logo de la naviera de su barco y precarga sus políticas.',
  hubDescription: 'MSC, Virgin Voyages… con su logo, propinas y políticas de cancelación.',
  new: 'Nueva naviera',
  newTitle: 'Nueva naviera',
  editTitle: (name: string) => `Editar naviera: ${name}`,
  empty: 'No hay navieras con este filtro.',
  columns: { logo: 'Logo', name: 'Nombre', ships: 'Barcos', status: 'Estado' },
  logoAlt: (name: string) => `Logo de ${name}`,
  fields: {
    name: 'Nombre',
    logo: 'Logo de la naviera',
    tipsPrepaid: 'Propina prepago por noche (USD, opcional)',
    tipsOnboard: 'Propina a bordo por noche (USD, opcional)',
    tipsNotes: 'Nota de propinas (opcional)',
  },
  tipsLegend: 'Propinas',
  errors: {
    logo: 'Elige el logo de la naviera.',
    amount: 'Escribe un monto en USD de 0 o más, con hasta 2 decimales (por ejemplo, 20 o 22,5).',
  },
  laterSections:
    'Las condiciones del paquete salen de la plantilla general, que es una sola para todas las navieras (Catálogos › Plantilla de condiciones).',
} as const;

export const policiesCopy = {
  title: 'Políticas de cancelación',
  intro:
    'Una por rango de noches (por ejemplo, menos de 15 noches y 15 o más). Al crear un paquete se copia la que corresponde a su duración.',
  empty: 'Esta naviera todavía no tiene políticas.',
  saveLineFirst: 'Guarda la naviera para agregar sus políticas de cancelación.',
  add: 'Agregar política',
  edit: 'Editar',
  delete: 'Eliminar',
  editLabel: (name: string) => `Editar la política ${name}`,
  deleteLabel: (name: string) => `Eliminar la política ${name}`,
  inactive: 'Inactiva',
  nights: (text: string) => `Aplica a ${text}`,
  fields: {
    name: 'Nombre',
    minNights: 'Desde (noches, opcional)',
    maxNights: 'Hasta (noches, opcional)',
    isActive: 'Activa',
  },
  tiers: {
    legend: 'Tramos (días antes del zarpe)',
    from: 'Desde (días)',
    to: 'Hasta (vacío = o más)',
    type: 'Penalidad',
    value: 'Valor',
    types: { FIXED_USD_PER_PASSENGER: 'USD por pasajero', PERCENT_OF_TOTAL: '% del total' },
    add: 'Agregar tramo',
    remove: (n: number) => `Quitar el tramo ${n}`,
    rowLabel: (n: number, field: string) => `Tramo ${n}: ${field}`,
    invalid: 'Revisa este valor.',
    hint: 'Empieza en el día 0, sin huecos ni solapes, y deja abierto ("Hasta" vacío) el tramo de más días.',
  },
  penalty: (type: 'FIXED_USD_PER_PASSENGER' | 'PERCENT_OF_TOTAL', value: string) =>
    type === 'PERCENT_OF_TOTAL' ? `${value} % del total` : `USD ${value} por pasajero`,
  range: (min: number, max: number | null) =>
    max === null ? `${min} días o más` : `${min} a ${max} días`,
  errors: {
    nightsInvalid: 'Escribe un número entero de noches.',
    nightsOrder: 'El máximo de noches debe ser mayor o igual que el mínimo.',
  },
  confirmDelete: (name: string) => `¿Eliminar la política «${name}»?`,
  cancel: 'Cancelar',
  save: 'Guardar política',
  saving: 'Guardando…',
} as const;

/** HU-CRU-02 · Barcos y su galería. */
export const shipsCopy = {
  metaTitle: 'Barcos',
  title: 'Barcos',
  intro:
    'Cada barco pertenece a una naviera. Para elegirlo en un paquete necesita al menos una categoría de cabina activa.',
  hubDescription: 'Ficha técnica, galería de 4 a 12 fotos y categorías de cabina.',
  new: 'Nuevo barco',
  newTitle: 'Nuevo barco',
  editTitle: (name: string) => `Editar barco: ${name}`,
  empty: 'No hay barcos con este filtro.',
  noCruiseLines: 'Primero crea una naviera activa: cada barco pertenece a una.',
  columns: {
    cover: 'Portada',
    name: 'Nombre',
    cruiseLine: 'Naviera',
    cruiseType: 'Tipo',
    ratio: 'Espacio',
    cabins: 'Categorías activas',
    status: 'Estado',
  },
  coverAlt: (name: string) => `Portada de ${name}`,
  notSelectable: 'Sin categorías activas: no aparece al crear paquetes.',
  inactiveLine: '(naviera inactiva)',
  ratio: (value: number | null) => (value === null ? '—' : `${value}:1`),
  ratioHint:
    'El ratio de espacio (tonelaje por pasajero) lo calcula la base al guardar; cuanto más alto, más espacio por pasajero.',
  sections: { general: 'Datos del barco', specs: 'Ficha técnica', gallery: 'Galería' },
  fields: {
    cruiseLine: 'Naviera',
    cruiseLinePlaceholder: 'Elige una naviera',
    name: 'Nombre',
    description: 'Descripción',
    videoUrl: 'Video (YouTube o Vimeo, opcional)',
    yearBuilt: 'Año de construcción',
    yearRenovated: 'Año de renovación (opcional)',
    tonnage: 'Tonelaje (toneladas brutas)',
    tonnageOptional: 'Tonelaje (toneladas brutas, opcional)',
    maxPassengers: 'Capacidad de pasajeros',
    totalCabins: 'Total de cabinas (opcional)',
    crew: 'Tripulación (opcional)',
    lengthFt: 'Eslora en pies (opcional)',
    beamFt: 'Manga en pies (opcional)',
    flag: 'Bandera (opcional)',
    spaceRatio: 'Ratio de espacio',
  },
  /** D-86: el tipo de crucero es del barco; en los fluviales el tonelaje es opcional. */
  cruiseType: {
    label: 'Tipo de crucero',
    options: { MARITIME: 'Marítimo', RIVER: 'Fluvial' },
    hint: 'En los barcos fluviales el tonelaje es opcional: sin él no se muestra el ratio de espacio.',
  },
  descriptionHint: (length: number, max: number) =>
    `${length} de ${max} caracteres. Separa los párrafos con una línea en blanco.`,
  gallery: {
    hint: 'Entre 4 y 12 fotos JPG, PNG o WEBP. Marca una como portada y ordénalas con las flechas.',
    add: 'Agregar foto a la galería',
    count: (count: number, max: number) => `${count} de ${max} fotos`,
    cover: 'Portada',
    coverLabel: (n: number) => `Usar la foto ${n} como portada`,
    up: (n: number) => `Subir la foto ${n}`,
    down: (n: number) => `Bajar la foto ${n}`,
    remove: (n: number) => `Quitar la foto ${n}`,
    photoAlt: (n: number) => `Foto ${n} de la galería`,
    duplicate: 'Esa foto ya está en la galería.',
    full: (max: number) => `La galería admite hasta ${max} fotos.`,
    coverRequired: 'Marca una sola foto como portada.',
  },
  errors: {
    cruiseLine: 'Elige la naviera.',
    year: (min: number, max: number) => `Escribe un año entre ${min} y ${max}.`,
    yearOrder: 'Debe ser igual o posterior al año de construcción.',
    positive: 'Escribe un número entero mayor que 0.',
    measure: 'Escribe un número de 0 o más, con hasta 2 decimales.',
    videoUrl: 'Pega un enlace de YouTube o Vimeo (https://…).',
    descriptionTooLong: (max: number) => `La descripción admite hasta ${max} caracteres.`,
  },
  cabinsAfterSave: 'Guarda el barco para agregar sus categorías de cabina.',
} as const;

/** HU-CRU-03 · Categorías de cabina, dentro de la ficha del barco. */
export const cabinsCopy = {
  title: 'Categorías de cabina',
  intro:
    'Interior, Exterior, Balcón, Suite… En el paquete, cada tarifa usa una de estas categorías y muestra su descripción y foto.',
  empty:
    'Este barco todavía no tiene categorías. Sin al menos una activa no aparece al crear paquetes.',
  add: 'Agregar categoría',
  reorder: 'Cambiar orden',
  closeReorder: 'Terminar de ordenar',
  newTitle: 'Nueva categoría',
  editTitle: (name: string) => `Editar categoría: ${name}`,
  photoAlt: (name: string) => `Foto de la cabina ${name}`,
  size: (min: string | null, max: string | null) =>
    min && max
      ? `${min} a ${max} m²`
      : min
        ? `Desde ${min} m²`
        : max
          ? `Hasta ${max} m²`
          : 'Sin tamaño',
  fields: {
    name: 'Nombre',
    description: 'Descripción (opcional)',
    sizeMin: 'Tamaño mínimo en m² (opcional)',
    sizeMax: 'Tamaño máximo en m² (opcional)',
    photo: 'Foto de la cabina (opcional)',
  },
  errors: {
    size: 'Escribe un número de 0 a 9999, con hasta 2 decimales (por ejemplo, 17 o 17,5).',
    sizeOrder: 'El tamaño máximo debe ser mayor o igual que el mínimo.',
  },
  save: 'Guardar categoría',
  saving: 'Guardando…',
  cancel: 'Cancelar',
} as const;

/** HU-CRU-04 · Puertos y su carrusel. */
export const portsCopy = {
  metaTitle: 'Puertos',
  title: 'Puertos',
  intro: 'Se usan como puerto de salida y en el itinerario día a día, con sus fotos y descripción.',
  hubDescription: 'Miami, Ocean Cay, Barcelona… con país, fotos y enlace al mapa.',
  new: 'Nuevo puerto',
  newTitle: 'Nuevo puerto',
  editTitle: (name: string) => `Editar puerto: ${name}`,
  empty: 'No hay puertos con este filtro.',
  columns: { image: 'Imagen', name: 'Nombre', country: 'País', status: 'Estado' },
  imageAlt: (name: string) => `Imagen de ${name}`,
  fields: {
    name: 'Nombre',
    country: 'País',
    countryPlaceholder: 'Elige un país',
    shortDescription: 'Descripción corta (opcional)',
    mapUrl: 'Enlace al mapa (opcional)',
    images: 'Imágenes del carrusel',
  },
  descriptionHint: (length: number, max: number) => `${length} de ${max} caracteres.`,
  gallery: {
    hint: 'Entre 1 y 5 fotos JPG, PNG o WEBP. La primera es la principal; ordénalas con las flechas.',
    add: 'Agregar imagen al carrusel',
    count: (count: number, max: number) => `${count} de ${max} imágenes`,
    up: (n: number) => `Subir la imagen ${n}`,
    down: (n: number) => `Bajar la imagen ${n}`,
    remove: (n: number) => `Quitar la imagen ${n}`,
    photoAlt: (n: number) => `Imagen ${n} del carrusel`,
    main: 'Principal',
    duplicate: 'Esa imagen ya está en el carrusel.',
    full: (max: number) => `El carrusel admite hasta ${max} imágenes.`,
  },
  errors: {
    country: 'Elige el país.',
    mapUrl: 'Pega un enlace que empiece con https:// (por ejemplo, de Google Maps).',
  },
  picker: {
    label: 'Puerto',
    placeholder: 'Escribe para buscar (por ejemplo, Miami)',
    searching: 'Buscando…',
    noResults: 'No hay puertos con ese nombre.',
    create: (term: string) => (term ? `Crear puerto «${term}»` : 'Crear puerto'),
    clear: 'Quitar el puerto elegido',
    selected: (name: string, country: string) => `${name} (${country})`,
    dialogTitle: 'Nuevo puerto',
    close: 'Cerrar',
    error: 'No pudimos buscar los puertos. Intenta nuevamente.',
  },
} as const;

export const inclusionItemsCopy = {
  metaTitle: 'Ítems Incluye / No incluye',
  title: 'Ítems Incluye / No incluye',
  intro:
    'Lista maestra de lo que un paquete incluye o no incluye. En el paquete se eligen de aquí para no escribirlos cada vez.',
  hubDescription: 'Tasas portuarias, pensión completa, propinas… con su ícono.',
  new: 'Nuevo ítem',
  newTitle: 'Nuevo ítem',
  editTitle: (label: string) => `Editar ítem: ${label}`,
  empty: 'No hay ítems con este filtro.',
  columns: { icon: 'Ícono', label: 'Texto', suggestedType: 'Se sugiere en', status: 'Estado' },
  fields: {
    label: 'Texto',
    icon: 'Ícono (opcional)',
    noIcon: 'Sin ícono',
    suggestedType: 'Se sugiere en',
  },
  suggestedTypes: { INCLUDED: 'Incluye', EXCLUDED: 'No incluye', BOTH: 'Ambos' },
  iconNames: {
    ship: 'Barco',
    bed: 'Cama',
    plane: 'Avión',
    bus: 'Bus',
    'suitcase-rolling': 'Maleta',
    utensils: 'Cubiertos',
    'mug-hot': 'Taza',
    'martini-glass': 'Copa',
    wifi: 'Wifi',
    'umbrella-beach': 'Playa',
    water: 'Agua',
    'person-hiking': 'Excursión',
    camera: 'Cámara',
    spa: 'Spa',
    child: 'Niño',
    ticket: 'Entrada',
    passport: 'Pasaporte',
    'shield-halved': 'Seguro',
    'hand-holding-dollar': 'Propina',
    receipt: 'Tasas',
    check: 'Visto',
    xmark: 'Equis',
  },
} as const;

/** D-35: ítems habituales de la naviera, que se precargan al crear un paquete. */
export const cruiseLineInclusionsCopy = {
  title: 'Ítems habituales "Incluye / No incluye"',
  intro: 'Se precargan al crear un paquete de esta naviera. En el paquete se pueden cambiar.',
  empty: 'Esta naviera todavía no tiene ítems habituales.',
  add: 'Agregar ítem',
  pick: 'Elige un ítem',
  item: 'Ítem',
  kind: 'Tipo',
  kinds: { INCLUDED: 'Incluye', EXCLUDED: 'No incluye' },
  detail: 'Detalle (opcional)',
  detailPlaceholder: 'Por ejemplo: USD 16 por persona por noche',
  inactive: '(inactivo)',
  up: (n: number) => `Subir el ítem ${n}`,
  down: (n: number) => `Bajar el ítem ${n}`,
  remove: (n: number) => `Quitar el ítem ${n}`,
  save: 'Guardar ítems habituales',
  saving: 'Guardando…',
  saved: 'Ítems habituales guardados.',
  noOptions: 'No hay ítems activos. Créalos en Catálogos › Ítems Incluye / No incluye.',
  errors: {
    pick: 'Elige el ítem de cada fila.',
    duplicated: 'Hay ítems repetidos: deja uno de cada uno.',
    detailTooLong: (max: number) => `El detalle admite hasta ${max} caracteres.`,
  },
} as const;

/** HU-CRU-08 · D-44: la única plantilla general de condiciones. */
export const conditionTemplateCopy = {
  metaTitle: 'Plantilla de condiciones',
  title: 'Plantilla de condiciones',
  intro:
    'Una sola plantilla para todos los paquetes. Al crear un paquete se copia su texto; los paquetes ya creados no cambian al editarla.',
  hubDescription: 'Pasaporte, visados, impuestos, cabina garantizada… para todos los paquetes.',
  missing:
    'Todavía no hay plantilla. Mientras no la escribas, los paquetes nuevos quedan sin condiciones precargadas.',
  field: 'Texto de la plantilla',
  hint: 'Separa los párrafos con una línea en blanco. Para una viñeta, empieza la línea con "- ".',
  count: (length: number, max: number) =>
    `${length.toLocaleString('es-CL')} de ${max.toLocaleString('es-CL')} caracteres.`,
  preview: 'Vista previa',
  previewEmpty: 'Escribe el texto para ver cómo queda.',
  save: 'Guardar plantilla',
  saving: 'Guardando…',
  saved: 'Plantilla guardada.',
  errors: {
    required: 'Escribe el texto de la plantilla.',
    tooLong: (max: number) =>
      `La plantilla admite hasta ${max.toLocaleString('es-CL')} caracteres.`,
  },
} as const;

/** Tarjetas del índice de catálogos. */
export const catalogSections = [
  {
    href: '/admin/catalogos/navieras',
    title: cruiseLinesCopy.title,
    description: cruiseLinesCopy.hubDescription,
  },
  {
    href: '/admin/catalogos/barcos',
    title: shipsCopy.title,
    description: shipsCopy.hubDescription,
  },
  {
    href: '/admin/catalogos/puertos',
    title: portsCopy.title,
    description: portsCopy.hubDescription,
  },
  {
    href: '/admin/catalogos/items',
    title: inclusionItemsCopy.title,
    description: inclusionItemsCopy.hubDescription,
  },
  {
    href: '/admin/catalogos/condiciones',
    title: conditionTemplateCopy.title,
    description: conditionTemplateCopy.hubDescription,
  },
  {
    href: '/admin/catalogos/regiones',
    title: regionsCopy.title,
    description: regionsCopy.hubDescription,
  },
  {
    href: '/admin/catalogos/eventos',
    title: eventsCopy.title,
    description: eventsCopy.hubDescription,
  },
] as const;
