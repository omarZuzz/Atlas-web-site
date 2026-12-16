/** Reglas del barco compartidas por la API y el panel (HU-CRU-02, D-38). */
export const SHIP_GALLERY = { min: 4, max: 12 } as const;
export const SHIP_DESCRIPTION_MAX = 1500;
export const SHIP_FIRST_YEAR = 1950;

/** D-86: tipo de crucero del barco (`ships.cruise_type`). El paquete lo toma de su barco. */
export const CRUISE_TYPES = ['MARITIME', 'RIVER'] as const;
export type CruiseType = (typeof CRUISE_TYPES)[number];

/** D-86: el tonelaje es obligatorio en los barcos marítimos; los fluviales no lo informan. */
export const tonnageRequired = (cruiseType: CruiseType): boolean => cruiseType === 'MARITIME';

/** Eslora y manga en pies (`Decimal(8,2)`), como texto. */
export const MEASURE_PATTERN = /^\d{1,6}(\.\d{1,2})?$/;

/** Tamaño de cabina en m² (`Decimal(6,2)`), como texto. */
export const CABIN_SIZE_PATTERN = /^\d{1,4}(\.\d{1,2})?$/;

/** Solo enlaces de YouTube o Vimeo (`https`). */
export const VIDEO_URL_PATTERN =
  /^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)[\w-]{6,}|youtu\.be\/[\w-]{6,}|(?:player\.)?vimeo\.com\/(?:video\/)?\d+)\S*$/;

/** "Faltan 1 foto(s): el mínimo es 4" · "Sobran 2 foto(s): el máximo es 12" · null si está bien. */
export const galleryCountMessage = (count: number): string | null => {
  if (count < SHIP_GALLERY.min) {
    return `Faltan ${SHIP_GALLERY.min - count} foto(s): el mínimo es ${SHIP_GALLERY.min}.`;
  }
  if (count > SHIP_GALLERY.max) {
    return `Sobran ${count - SHIP_GALLERY.max} foto(s): el máximo es ${SHIP_GALLERY.max}.`;
  }
  return null;
};

/** Texto visible de una descripción en párrafos (sin espacios repetidos), para contar el largo. */
export const visibleTextLength = (text: string): number => text.replace(/\s+/g, ' ').trim().length;

/**
 * Ratio tonelaje / pasajero como lo calcula MySQL: `ROUND(tonnage / max_passengers)`. Sin
 * tonelaje (barcos fluviales, D-86) no hay ratio.
 */
export const spaceRatio = (tonnage: number | null, maxPassengers: number): number | null =>
  tonnage === null ? null : Math.round(tonnage / maxPassengers);
