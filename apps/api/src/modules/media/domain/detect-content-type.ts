import { MediaMimeType } from '@atlas/shared';

const startsWith = (data: Buffer, bytes: readonly number[], offset = 0): boolean =>
  data.length >= offset + bytes.length && bytes.every((byte, i) => data[offset + i] === byte);

const ascii = (text: string): number[] => [...text].map((char) => char.charCodeAt(0));

/** Un SVG es texto: se reconoce por su raíz `<svg`, tras la declaración XML y comentarios. */
const looksLikeSvg = (data: Buffer): boolean => {
  const head = data
    .subarray(0, 4096)
    .toString('utf8')
    .replace(/^\uFEFF/, '');
  // Fuera de un SVG no debería haber bytes nulos: descarta binarios con "<svg" incrustado.
  if (head.includes('\u0000')) return false;
  const withoutPrologue = head
    .replace(/<\?xml[\s\S]*?\?>/i, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!DOCTYPE[\s\S]*?>/i, '')
    .trimStart();
  return /^<svg[\s>]/i.test(withoutPrologue);
};

/**
 * RNF-CRU-04 · Tipo real de un archivo por su contenido (firmas), nunca por la extensión.
 * Solo reconoce los tipos que acepta la biblioteca (D-20); cualquier otro devuelve null.
 * Se usa en lugar de `file-type` porque su versión actual es solo ESM y no detecta SVG (D-23).
 */
export const detectContentType = (data: Buffer): MediaMimeType | null => {
  if (startsWith(data, [0xff, 0xd8, 0xff])) return MediaMimeType.JPEG;
  if (startsWith(data, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return MediaMimeType.PNG;
  if (startsWith(data, ascii('RIFF')) && startsWith(data, ascii('WEBP'), 8)) {
    return MediaMimeType.WEBP;
  }
  if (startsWith(data, ascii('%PDF-'))) return MediaMimeType.PDF;
  if (looksLikeSvg(data)) return MediaMimeType.SVG;
  return null;
};
