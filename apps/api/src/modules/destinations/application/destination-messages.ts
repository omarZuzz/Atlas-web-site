const packages = (count: number) => `${count} paquete${count === 1 ? '' : 's'}`;

/** Mensajes al usuario del módulo destinations (HU-CRU-09). */
export const REGION_MESSAGES = {
  notFound: 'No encontramos la región.',
  duplicateName: 'Ya existe una región con ese nombre.',
  duplicateSlug: 'Ya existe una región con ese slug.',
  inUse: (count: number) => `Está en uso en ${packages(count)}; puedes desactivarla.`,
  inUseUnknown: 'Está en uso en paquetes; puedes desactivarla.',
  orderMismatch: 'El orden debe incluir todas las regiones, una sola vez cada una.',
} as const;

export const SPECIAL_EVENT_MESSAGES = {
  notFound: 'No encontramos el evento.',
  duplicateSlug: 'Ya existe un evento con ese slug.',
  inUse: (count: number) => `Está en uso en ${packages(count)}; puedes desactivarlo.`,
  inUseUnknown: 'Está en uso en paquetes; puedes desactivarlo.',
  datesOrder: 'La fecha de fin debe ser igual o posterior a la fecha de inicio.',
} as const;

export const SLUG_MESSAGES = {
  invalid: 'El slug solo admite minúsculas, números y guiones (por ejemplo, caribe-y-bahamas).',
  empty: 'No pudimos generar el slug a partir del nombre; escríbelo.',
} as const;
