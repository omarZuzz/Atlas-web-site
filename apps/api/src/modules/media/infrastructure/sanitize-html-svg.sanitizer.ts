import { Injectable } from '@nestjs/common';
import sanitizeHtml from 'sanitize-html';
import type { SvgSanitizer } from '../domain/media-ports.js';

/** Elementos de dibujo de SVG. Sin `script`, `foreignObject`, `iframe` ni animaciones (`set`, `animate`). */
const SVG_TAGS = [
  'svg',
  'g',
  'defs',
  'symbol',
  'use',
  'title',
  'desc',
  'path',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'text',
  'tspan',
  'textPath',
  'linearGradient',
  'radialGradient',
  'stop',
  'clipPath',
  'mask',
  'pattern',
  'marker',
  'filter',
  'feGaussianBlur',
  'feOffset',
  'feBlend',
  'feColorMatrix',
  'feFlood',
  'feComposite',
  'feMerge',
  'feMergeNode',
  'image',
  'style',
];

/** Atributos de presentación y geometría. Ningún `on*` (eventos) ni `xlink:href` externo. */
const SVG_ATTRIBUTES = [
  'id',
  'class',
  'style',
  'transform',
  'fill',
  'fill-opacity',
  'fill-rule',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-opacity',
  'opacity',
  'clip-path',
  'clip-rule',
  'mask',
  'filter',
  'x',
  'y',
  'x1',
  'y1',
  'x2',
  'y2',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'fx',
  'fy',
  'd',
  'points',
  'width',
  'height',
  'viewBox',
  'preserveAspectRatio',
  'xmlns',
  'xmlns:xlink',
  'version',
  'href',
  'xlink:href',
  'offset',
  'stop-color',
  'stop-opacity',
  'gradientUnits',
  'gradientTransform',
  'spreadMethod',
  'patternUnits',
  'patternTransform',
  'clipPathUnits',
  'maskUnits',
  'markerWidth',
  'markerHeight',
  'refX',
  'refY',
  'orient',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'text-anchor',
  'dominant-baseline',
  'letter-spacing',
  'dx',
  'dy',
  'stdDeviation',
  'in',
  'in2',
  'result',
  'mode',
  'values',
  'type',
  'operator',
  'flood-color',
  'flood-opacity',
  'color',
  'display',
  'visibility',
];

/** Solo referencias internas (`#id`) o imágenes incrustadas: nunca `javascript:` ni URLs externas. */
const SAFE_REFERENCE = /^(#[\w.-]+|data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=\s]+)$/i;

/**
 * RNF-CRU-04 y HU-CRU-50 · criterio 4. Lista blanca sobre `sanitize-html` en modo XML (conserva
 * mayúsculas de `viewBox`, `linearGradient`, etc.). Lo que no está en la lista se descarta.
 */
@Injectable()
export class SanitizeHtmlSvgSanitizer implements SvgSanitizer {
  sanitize(svg: string): string {
    return sanitizeHtml(svg, {
      allowedTags: SVG_TAGS,
      allowedAttributes: { '*': SVG_ATTRIBUTES },
      allowedSchemes: [],
      allowProtocolRelative: false,
      // `script`, `foreignObject`, etc. se eliminan con todo su contenido.
      nonTextTags: ['script', 'foreignObject', 'iframe', 'noscript', 'textarea', 'option'],
      allowVulnerableTags: true, // `style` dentro del SVG; se limpia abajo.
      parser: { xmlMode: true, lowerCaseTags: false, lowerCaseAttributeNames: false },
      exclusiveFilter: (frame) =>
        frame.tag === 'style' && /@import|url\s*\(|expression/i.test(frame.text),
      transformTags: {
        '*': (tagName, attribs) => {
          const clean: Record<string, string> = {};
          for (const [name, value] of Object.entries(attribs)) {
            const isReference = name === 'href' || name === 'xlink:href';
            if (isReference && !SAFE_REFERENCE.test(value.trim())) continue;
            if (name === 'style' && /url\s*\(|expression|@import/i.test(value)) continue;
            clean[name] = value;
          }
          return { tagName, attribs: clean };
        },
      },
    }).trim();
  }
}
