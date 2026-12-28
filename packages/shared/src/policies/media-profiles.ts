/**
 * HU-CRU-50 · Perfiles de uso de la biblioteca de archivos (D-20). La API los aplica siempre;
 * la web los usa para avisar antes de subir y para el filtro del selector de archivos.
 */
export const MediaMimeType = {
  JPEG: 'image/jpeg',
  PNG: 'image/png',
  WEBP: 'image/webp',
  SVG: 'image/svg+xml',
  PDF: 'application/pdf',
} as const;

export type MediaMimeType = (typeof MediaMimeType)[keyof typeof MediaMimeType];

export const MEDIA_MIME_TYPES = Object.values(MediaMimeType) as [MediaMimeType, ...MediaMimeType[]];

/** Extensión que se guarda para cada tipo, y nombre para los mensajes. */
export const MEDIA_TYPE_INFO: Record<MediaMimeType, { extension: string; label: string }> = {
  'image/jpeg': { extension: 'jpg', label: 'JPG' },
  'image/png': { extension: 'png', label: 'PNG' },
  'image/webp': { extension: 'webp', label: 'WEBP' },
  'image/svg+xml': { extension: 'svg', label: 'SVG' },
  'application/pdf': { extension: 'pdf', label: 'PDF' },
};

const MB = 1024 * 1024;

export interface MediaProfileRule {
  label: string;
  types: readonly MediaMimeType[];
  maxBytes: number;
  /** Ancho igual al alto. */
  square?: boolean;
  minWidth?: number;
  minHeight?: number;
}

export const MEDIA_PROFILES = {
  logo: { label: 'logo', types: ['image/svg+xml', 'image/png', 'image/webp'], maxBytes: 2 * MB },
  photo: { label: 'foto', types: ['image/jpeg', 'image/png', 'image/webp'], maxBytes: 8 * MB },
  map: {
    label: 'mapa',
    types: ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'],
    maxBytes: 8 * MB,
  },
  square: {
    label: 'imagen cuadrada',
    types: ['image/jpeg', 'image/png', 'image/webp'],
    maxBytes: 8 * MB,
    square: true,
    minWidth: 400,
    minHeight: 400,
  },
  pdf: { label: 'PDF', types: ['application/pdf'], maxBytes: 10 * MB },
} as const satisfies Record<string, MediaProfileRule>;

export type MediaProfile = keyof typeof MEDIA_PROFILES;

export const MEDIA_PROFILE_NAMES = Object.keys(MEDIA_PROFILES) as [MediaProfile, ...MediaProfile[]];

/** Tamaño máximo de cualquier perfil: límite duro de la subida. */
export const MEDIA_MAX_UPLOAD_BYTES = Math.max(
  ...Object.values(MEDIA_PROFILES).map((rule) => rule.maxBytes),
);

/** `8,4 MB` (es-CL, un decimal como máximo). */
export const formatMegabytes = (bytes: number): string =>
  `${(bytes / MB).toLocaleString('es-CL', { maximumFractionDigits: 1 })} MB`;

/** "JPG, PNG o WEBP" */
export const describeMediaTypes = (types: readonly MediaMimeType[]): string => {
  const labels = types.map((type) => MEDIA_TYPE_INFO[type].label);
  return labels.length > 1
    ? `${labels.slice(0, -1).join(', ')} o ${labels.at(-1) ?? ''}`
    : (labels[0] ?? '');
};

/** Mensajes compartidos por la API y la web, para que digan exactamente lo mismo. */
export const mediaMessages = {
  tooLarge: (bytes: number, maxBytes: number) =>
    `El archivo pesa ${formatMegabytes(bytes)}; el máximo es ${formatMegabytes(maxBytes)}.`,
  typeNotAllowed: (profile: MediaProfile) =>
    `Para ${MEDIA_PROFILES[profile].label} solo se aceptan archivos ${describeMediaTypes(MEDIA_PROFILES[profile].types)}.`,
} as const;

/** `true` si un archivo ya subido cumple el tipo y el peso de un perfil (al elegirlo de la biblioteca). */
export const fitsMediaProfile = (
  media: { mimeType: string; sizeBytes: number; width?: number | null; height?: number | null },
  profile: MediaProfile,
): boolean => {
  const rule: MediaProfileRule = MEDIA_PROFILES[profile];
  if (!(rule.types as readonly string[]).includes(media.mimeType)) return false;
  if (media.sizeBytes > rule.maxBytes) return false;
  // Un archivo de la biblioteca subido con otro perfil también debe cumplir las medidas.
  const { width, height } = media;
  if (typeof width === 'number' && typeof height === 'number') {
    if (rule.square && width !== height) return false;
    if (rule.minWidth && width < rule.minWidth) return false;
    if (rule.minHeight && height < rule.minHeight) return false;
  }
  return true;
};
