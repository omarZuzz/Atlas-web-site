import {
  MEDIA_PROFILES,
  MEDIA_TYPE_INFO,
  mediaMessages,
  type MediaMimeType,
  type MediaProfile,
  type MediaProfileRule,
} from '@atlas/shared';

/** Extensiones que se aceptan en el nombre original para cada tipo real. */
const EXTENSIONS: Record<MediaMimeType, readonly string[]> = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp'],
  'image/svg+xml': ['svg'],
  'application/pdf': ['pdf'],
};

const KNOWN_EXTENSIONS = new Set(Object.values(EXTENSIONS).flat());

export const MEDIA_RULE_MESSAGES = {
  ...mediaMessages,
  unknownType:
    'No reconocemos el tipo de este archivo. Sube una imagen JPG, PNG, WEBP o SVG, o un PDF.',
  extensionMismatch: (extension: string, type: MediaMimeType) =>
    `El archivo tiene extensión .${extension} pero su contenido es ${MEDIA_TYPE_INFO[type].label}. Revisa que sea el archivo correcto.`,
  unreadableImage: 'No pudimos leer la imagen: puede estar dañada.',
  emptySvg: 'El SVG no tiene contenido válido después de limpiarlo.',
  notSquare: (width: number, height: number) =>
    `La imagen debe ser cuadrada (mide ${width} × ${height} px).`,
  tooSmall: (width: number, height: number, minWidth: number, minHeight: number) =>
    `La imagen mide ${width} × ${height} px; el mínimo es ${minWidth} × ${minHeight} px.`,
} as const;

export const extensionOf = (name: string | null | undefined): string | null => {
  const match = /\.([a-z0-9]+)$/i.exec(name ?? '');
  return match?.[1]?.toLowerCase() ?? null;
};

/** Reglas que dependen solo del archivo recibido: tamaño, tipo real y extensión (CA2 y CA3). */
export const checkFile = (
  profile: MediaProfile,
  input: { sizeBytes: number; detected: MediaMimeType | null; originalName: string | null },
): string | null => {
  const rule = MEDIA_PROFILES[profile];
  if (input.sizeBytes > rule.maxBytes) {
    return MEDIA_RULE_MESSAGES.tooLarge(input.sizeBytes, rule.maxBytes);
  }
  if (!input.detected) return MEDIA_RULE_MESSAGES.unknownType;

  const extension = extensionOf(input.originalName);
  if (
    extension &&
    KNOWN_EXTENSIONS.has(extension) &&
    !EXTENSIONS[input.detected].includes(extension)
  ) {
    return MEDIA_RULE_MESSAGES.extensionMismatch(extension, input.detected);
  }
  if (!(rule.types as readonly MediaMimeType[]).includes(input.detected)) {
    return MEDIA_RULE_MESSAGES.typeNotAllowed(profile);
  }
  return null;
};

/** Reglas de dimensiones del perfil (p. ej. `square`: cuadrada y mínimo 400 × 400). */
export const checkDimensions = (
  profile: MediaProfile,
  dimensions: { width: number; height: number },
): string | null => {
  const rule: MediaProfileRule = MEDIA_PROFILES[profile];
  const { width, height } = dimensions;
  if (
    (rule.minWidth !== undefined && width < rule.minWidth) ||
    (rule.minHeight !== undefined && height < rule.minHeight)
  ) {
    return MEDIA_RULE_MESSAGES.tooSmall(width, height, rule.minWidth ?? 0, rule.minHeight ?? 0);
  }
  if (rule.square && width !== height) return MEDIA_RULE_MESSAGES.notSquare(width, height);
  return null;
};
