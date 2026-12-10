/** D-38 y D-44: textos en párrafos (descripciones, condiciones) sin etiquetas HTML. */
export interface PlainTextSanitizer {
  sanitize(text: string): string;
}

export const PLAIN_TEXT_SANITIZER = Symbol('PLAIN_TEXT_SANITIZER');
