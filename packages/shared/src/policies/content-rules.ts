/** EP-CRU-04 · Contenido comercial: reglas compartidas por la API y el panel. */

/** HU-CRU-20 · Tarjetas de "Lo mejor del viaje". */
export const HIGHLIGHT_TITLE_MAX = 60;
export const HIGHLIGHT_DESCRIPTION_MAX = 160;
/** Con más no se guarda; con menos de `HIGHLIGHT_CAROUSEL_MIN` la ficha no muestra el carrusel. */
export const PACKAGE_HIGHLIGHTS_MAX = 10;
export const HIGHLIGHT_CAROUSEL_MIN = 3;

/** HU-CRU-23 · Adicionales. */
export const EXTRA_NAME_MAX = 120;
export const EXTRA_DESCRIPTION_MAX = 1000;
export const PACKAGE_EXTRAS_MAX = 20;

/**
 * HU-CRU-21 · criterio 2: compara las condiciones sin fijarse en espacios repetidos, saltos de
 * línea de Windows ni líneas en blanco de más.
 */
export const normalizeConditions = (text: string): string =>
  text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trim().replace(/\s+/g, ' '))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

export const conditionsDifferFromTemplate = (body: string, template: string): boolean =>
  normalizeConditions(body) !== normalizeConditions(template);
