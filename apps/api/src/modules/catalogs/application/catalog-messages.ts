const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Mensajes al usuario de las navieras (HU-CRU-01). */
export const CRUISE_LINE_MESSAGES = {
  notFound: 'No encontramos la naviera.',
  duplicateName: 'Ya existe una naviera con ese nombre.',
  hasShips: (ships: number) => `Tiene ${count(ships, 'barco', 'barcos')}; puedes desactivarla.`,
  inUseUnknown: 'Está en uso; puedes desactivarla.',
  logoMissing: 'Elige el logo de la naviera.',
  logoNotFound: 'El logo elegido ya no existe en la biblioteca. Elige otro.',
  logoProfile: 'El logo debe ser SVG, PNG o WEBP de hasta 2 MB.',
} as const;

export const CANCELLATION_POLICY_MESSAGES = {
  notFound: 'No encontramos la política de cancelación.',
  nightsOrder: 'El máximo de noches debe ser mayor o igual que el mínimo.',
  nightsOverlap: (name: string, range: string) =>
    `Se solapa con la política «${name}» (${range}). Ajusta el rango de noches.`,
  inUse: (packages: number) =>
    `Está en uso en ${count(packages, 'paquete', 'paquetes')}; puedes desactivarla.`,
} as const;

export const SHIP_MESSAGES = {
  notFound: 'No encontramos el barco.',
  duplicateName: 'Esa naviera ya tiene un barco con ese nombre.',
  cruiseLineNotFound: 'La naviera elegida ya no existe. Elige otra.',
  cruiseLineInactive: 'La naviera elegida está inactiva. Actívala o elige otra.',
  descriptionEmpty: 'Escribe la descripción del barco.',
  descriptionTooLong: (max: number, length: number) =>
    `La descripción admite hasta ${max} caracteres; tiene ${length}.`,
  yearBuiltFuture: (year: number) => `El año de construcción no puede ser posterior a ${year}.`,
  yearRenovatedFuture: (year: number) => `El año de renovación no puede ser posterior a ${year}.`,
  yearRenovatedBefore: 'El año de renovación debe ser igual o posterior al de construcción.',
  coverCount: 'Marca una sola foto como portada.',
  duplicatedImage: 'La misma foto está dos veces en la galería.',
  imageNotFound: (count: number) =>
    `${count} foto(s) de la galería ya no existen en la biblioteca. Quítalas o elige otras.`,
  imageProfile: (count: number) =>
    `${count} archivo(s) de la galería no son fotos JPG, PNG o WEBP de hasta 8 MB.`,
  inUse: (packages: number) =>
    `Está en uso en ${count(packages, 'paquete', 'paquetes')}; puedes desactivarlo.`,
  inUseUnknown: 'Está en uso; puedes desactivarlo.',
} as const;

export const CABIN_CATEGORY_MESSAGES = {
  notFound: 'No encontramos la categoría de cabina.',
  duplicateName: 'Este barco ya tiene una categoría con ese nombre.',
  sizeOrder: 'El tamaño máximo debe ser mayor o igual que el mínimo.',
  photoNotFound: 'La foto elegida ya no existe en la biblioteca. Elige otra.',
  photoProfile: 'La foto debe ser JPG, PNG o WEBP de hasta 8 MB.',
  orderMismatch: 'El orden no coincide con las categorías del barco. Recarga la página.',
  inUse: (packages: number) =>
    `Está en uso en ${count(packages, 'paquete', 'paquetes')}; puedes desactivarla.`,
} as const;
