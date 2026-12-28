/** Reglas del puerto compartidas por la API y el panel (HU-CRU-04). */
export const PORT_GALLERY = { min: 1, max: 5 } as const;
export const PORT_NAME_MAX = 150;
export const PORT_DESCRIPTION_MAX = 600;
export const PORT_MAP_URL_MAX = 500;

/** Enlace al mapa: `http(s)://` con dominio. */
export const HTTP_URL_PATTERN = /^https?:\/\/[^\s/$.?#][^\s]*\.[^\s]{2,}$/i;

/** "Faltan 1 imagen(es): el mínimo es 1." · "Sobran 1 imagen(es): el máximo es 5." · null. */
export const portGalleryMessage = (count: number): string | null => {
  if (count < PORT_GALLERY.min) {
    return `Faltan ${PORT_GALLERY.min - count} imagen(es): el mínimo es ${PORT_GALLERY.min}.`;
  }
  if (count > PORT_GALLERY.max) {
    return `Sobran ${count - PORT_GALLERY.max} imagen(es): el máximo es ${PORT_GALLERY.max}.`;
  }
  return null;
};
