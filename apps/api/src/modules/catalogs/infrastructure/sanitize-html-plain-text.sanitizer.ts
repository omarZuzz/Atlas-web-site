import { Injectable } from '@nestjs/common';
import sanitizeHtml from 'sanitize-html';
import type { PlainTextSanitizer } from '../domain/ship.js';

/**
 * D-38: la descripción del barco es texto plano en párrafos hasta que llegue el editor de
 * HU-CRU-08. Se quitan todas las etiquetas (y el contenido de `script`/`style`), se decodifican
 * las entidades y se normalizan los saltos de línea: como máximo una línea en blanco seguida.
 */
@Injectable()
export class SanitizeHtmlPlainTextSanitizer implements PlainTextSanitizer {
  sanitize(text: string): string {
    const stripped = sanitizeHtml(text, {
      allowedTags: [],
      allowedAttributes: {},
      nonTextTags: ['script', 'style', 'textarea', 'noscript'],
    });
    return decodeEntities(stripped)
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .map((line) => line.replace(/[\t ]+/g, ' ').trim())
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };

/** sanitize-html escapa `&`, `<` y `>`; se guardan como texto, React los escapa al mostrar. */
const decodeEntities = (text: string): string =>
  text.replace(/&(amp|lt|gt|quot|#39);/g, (_, name: string) => ENTITIES[name] ?? '');
