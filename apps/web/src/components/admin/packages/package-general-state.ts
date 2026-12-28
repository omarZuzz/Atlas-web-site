import {
  HTTP_URL_PATTERN,
  PACKAGE_BADGE_LABEL_MAX,
  PACKAGE_BADGES_MAX,
  PACKAGE_DESCRIPTION_MAX,
  PACKAGE_META_DESCRIPTION_MAX,
  PACKAGE_META_TITLE_MAX,
  PACKAGE_NIGHTS,
  PACKAGE_SLUG_MAX,
  PACKAGE_SUMMARY_MAX,
  PACKAGE_TITLE_MAX,
  SLUG_PATTERN,
  defaultMetaDescription,
  defaultMetaTitle,
  durationIsValid,
  normalizeForSearch,
  type MediaFile,
  type PackageDetail,
  type PortOption,
  type SavePackageGeneralRequest,
} from '@atlas/shared';

export interface GeneralDraft {
  /** Solo filtra los barcos (D-59); no se envía: la naviera es la del barco. */
  cruiseLineId: string;
  shipId: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  regionId: string;
  port: PortOption | null;
  specialEventId: string;
  durationDays: string;
  durationNights: string;
  durationIsManual: boolean;
  cover: MediaFile | null;
  pdf: MediaFile | null;
  pdfUrl: string;
  badges: string[];
  metaTitle: string;
  metaDescription: string;
}

export type GeneralField =
  | 'cruiseLineId'
  | 'shipId'
  | 'title'
  | 'slug'
  | 'summary'
  | 'description'
  | 'regionId'
  | 'port'
  | 'duration'
  | 'badges'
  | 'pdf'
  | 'metaTitle'
  | 'metaDescription';
export type GeneralIssue = 'required' | 'tooLong' | 'invalid';
export type GeneralErrors = Partial<Record<GeneralField, GeneralIssue>>;

/** Precarga el SEO desde el título y el resumen si está vacío (HU-CRU-10). */
export const toGeneralDraft = (detail: PackageDetail): GeneralDraft => ({
  cruiseLineId: detail.ship.cruiseLine.id,
  shipId: detail.ship.id,
  title: detail.title,
  slug: detail.slug,
  summary: detail.summary,
  description: detail.description,
  regionId: detail.region.id,
  port: {
    id: detail.departurePort.id,
    name: detail.departurePort.name,
    countryCode: detail.departurePort.countryCode,
  },
  specialEventId: detail.specialEvent?.id ?? '',
  durationDays: String(detail.durationDays),
  durationNights: String(detail.durationNights),
  durationIsManual: detail.durationIsManual,
  cover: detail.cover,
  pdf: detail.pdf,
  pdfUrl: detail.pdfUrl ?? '',
  badges: [...detail.badges],
  metaTitle: detail.metaTitle ?? defaultMetaTitle(detail.title),
  metaDescription: detail.metaDescription ?? defaultMetaDescription(detail.summary),
});

const integer = (text: string): number | null => (/^\d+$/.test(text.trim()) ? Number(text) : null);
const cleanBadge = (badge: string) => badge.trim().replace(/\s+/g, ' ');

/** Las mismas reglas que el DTO y el caso de uso de la API. */
export const validateGeneral = (draft: GeneralDraft): GeneralErrors => {
  const errors: GeneralErrors = {};
  if (!draft.cruiseLineId) errors.cruiseLineId = 'required';
  const tooLong = (field: GeneralField, text: string, max: number) => {
    if (text.trim().length > max) errors[field] = 'tooLong';
  };
  if (!draft.shipId) errors.shipId = 'required';
  if (!draft.title.trim()) errors.title = 'required';
  else tooLong('title', draft.title, PACKAGE_TITLE_MAX);
  const slug = draft.slug.trim();
  if (!slug) errors.slug = 'required';
  else if (!SLUG_PATTERN.test(slug) || slug.length > PACKAGE_SLUG_MAX) errors.slug = 'invalid';
  tooLong('summary', draft.summary, PACKAGE_SUMMARY_MAX);
  tooLong('description', draft.description, PACKAGE_DESCRIPTION_MAX);
  if (!draft.regionId) errors.regionId = 'required';
  if (!draft.port) errors.port = 'required';
  const days = integer(draft.durationDays);
  const nights = integer(draft.durationNights);
  if (days === null || nights === null || !durationIsValid(days, nights)) {
    errors.duration = 'invalid';
  }
  const badges = draft.badges.map(cleanBadge);
  const keys = new Set(badges.map(normalizeForSearch));
  if (
    badges.length > PACKAGE_BADGES_MAX ||
    badges.some((badge) => !badge || badge.length > PACKAGE_BADGE_LABEL_MAX) ||
    keys.size !== badges.length
  ) {
    errors.badges = 'invalid';
  }
  if (draft.pdf && draft.pdfUrl.trim()) errors.pdf = 'invalid';
  else if (draft.pdfUrl.trim() && !HTTP_URL_PATTERN.test(draft.pdfUrl.trim()))
    errors.pdf = 'invalid';
  tooLong('metaTitle', draft.metaTitle, PACKAGE_META_TITLE_MAX);
  tooLong('metaDescription', draft.metaDescription, PACKAGE_META_DESCRIPTION_MAX);
  return errors;
};

export const toGeneralRequest = (
  draft: GeneralDraft,
  updatedAt: string,
): SavePackageGeneralRequest => ({
  updatedAt,
  shipId: draft.shipId,
  title: draft.title.trim(),
  slug: draft.slug.trim(),
  summary: draft.summary.trim(),
  description: draft.description,
  regionId: draft.regionId,
  departurePortId: draft.port?.id ?? '',
  specialEventId: draft.specialEventId || null,
  durationDays: Number(draft.durationDays),
  durationNights: Number(draft.durationNights),
  durationIsManual: draft.durationIsManual,
  coverMediaId: draft.cover?.id ?? null,
  pdfMediaId: draft.pdf?.id ?? null,
  pdfUrl: draft.pdfUrl.trim() || null,
  badges: draft.badges.map(cleanBadge),
  metaTitle: draft.metaTitle.trim() || null,
  metaDescription: draft.metaDescription.trim() || null,
});

/**
 * D-57: sin "Duración manual", la duración la fija el itinerario (días = N, noches = N − 1) cuando
 * este tiene 2 días o más; en ese caso los campos no se editan en el paso 1.
 */
export const durationFromItinerary = (detail: PackageDetail, manual: boolean): boolean =>
  !manual && detail.itineraryDays.length >= 2;

/** Para el aviso de cambios sin guardar. */
export const sameGeneral = (a: GeneralDraft, b: GeneralDraft): boolean =>
  JSON.stringify(toGeneralRequest(a, '')) === JSON.stringify(toGeneralRequest(b, ''));

/** Formulario de alta (D-47). */
export interface CreateDraft {
  cruiseLineId: string;
  shipId: string;
  title: string;
  regionId: string;
  port: PortOption | null;
  durationNights: string;
}

export const validateCreate = (
  draft: CreateDraft,
): Partial<Record<keyof CreateDraft, GeneralIssue>> => {
  const errors: Partial<Record<keyof CreateDraft, GeneralIssue>> = {};
  if (!draft.cruiseLineId) errors.cruiseLineId = 'required';
  if (!draft.shipId) errors.shipId = 'required';
  if (!draft.title.trim()) errors.title = 'required';
  else if (draft.title.trim().length > PACKAGE_TITLE_MAX) errors.title = 'tooLong';
  if (!draft.regionId) errors.regionId = 'required';
  if (!draft.port) errors.port = 'required';
  const nights = integer(draft.durationNights);
  if (nights === null || nights < PACKAGE_NIGHTS.min || nights > PACKAGE_NIGHTS.max) {
    errors.durationNights = 'invalid';
  }
  return errors;
};
