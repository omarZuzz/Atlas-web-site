/** Slugs de URL: minúsculas, números y guiones simples (`caribe-y-bahamas`). */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SLUG_MAX_LENGTH = 120;

/**
 * Genera el slug a partir de un nombre: quita tildes, pasa a minúsculas y reemplaza todo lo que no
 * sea letra o número por un guion (`"Mediterráneo & Islas"` → `"mediterraneo-islas"`).
 */
export const toSlug = (text: string, maxLength: number = SLUG_MAX_LENGTH): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ñ/g, 'n')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength)
    .replace(/-+$/g, '');
