import {
  describeMediaTypes,
  formatMegabytes,
  MEDIA_PROFILES,
  MEDIA_TYPE_INFO,
  mediaMessages,
  type MediaMimeType,
  type MediaProfile,
} from '@atlas/shared';
import { mediaCopy } from '@/data/media-copy';

/** Valor del atributo `accept` del input de archivo para el perfil. */
export const acceptFor = (profile: MediaProfile): string => {
  const types: readonly MediaMimeType[] = MEDIA_PROFILES[profile].types;
  return types
    .flatMap((type) => [type, `.${MEDIA_TYPE_INFO[type].extension}`])
    .concat(types.includes('image/jpeg') ? ['.jpeg'] : [])
    .join(',');
};

/** Ayuda bajo el selector: tipos, peso máximo y, si aplica, la regla de dimensiones. */
export const hintFor = (profile: MediaProfile): string => {
  const rule = MEDIA_PROFILES[profile];
  const base = mediaCopy.hint(describeMediaTypes(rule.types), formatMegabytes(rule.maxBytes));
  return 'square' in rule && rule.square ? `${base} · ${mediaCopy.squareHint}` : base;
};

/**
 * Aviso inmediato antes de subir (peso y tipo declarado por el navegador). Es solo una ayuda:
 * la API vuelve a validar todo con el contenido real y responde con el mismo mensaje.
 */
export const checkBeforeUpload = (
  profile: MediaProfile,
  file: { size: number; type: string },
): string | null => {
  const rule = MEDIA_PROFILES[profile];
  if (file.size > rule.maxBytes) return mediaMessages.tooLarge(file.size, rule.maxBytes);
  if (file.type && !(rule.types as readonly string[]).includes(file.type)) {
    return mediaMessages.typeNotAllowed(profile);
  }
  return null;
};

export const isImage = (mimeType: MediaMimeType): boolean => mimeType !== 'application/pdf';
