import { toSlug } from './slug.js';

/** HU-CRU-10 · Datos generales del paquete. */
export const PACKAGE_TITLE_MAX = 120;
export const PACKAGE_SLUG_MAX = 160;
export const PACKAGE_SUMMARY_MAX = 300;
/** D-46: descripción en texto plano con párrafos y viñetas (como las condiciones, D-44). */
export const PACKAGE_DESCRIPTION_MAX = 5000;
export const PACKAGE_BADGES_MAX = 4;
export const PACKAGE_BADGE_LABEL_MAX = 60;
export const PACKAGE_META_TITLE_MAX = 70;
export const PACKAGE_META_DESCRIPTION_MAX = 160;
export const PACKAGE_PDF_URL_MAX = 500;
export const PACKAGE_NIGHTS = { min: 1, max: 365 } as const;
export const PACKAGE_DAYS_MAX = 366;

/** D-47: al crear se piden las noches; los días parten en noches + 1 y se pueden editar. */
export const defaultDurationDays = (nights: number): number => nights + 1;

/** Igual que el CHECK `packages_duration_chk`: días ≥ 1 y noches ≤ días. */
export const durationIsValid = (days: number, nights: number): boolean =>
  Number.isInteger(days) &&
  Number.isInteger(nights) &&
  days >= 1 &&
  days <= PACKAGE_DAYS_MAX &&
  nights >= PACKAGE_NIGHTS.min &&
  nights <= PACKAGE_NIGHTS.max &&
  nights <= days;

export const packageSlug = (title: string): string => toSlug(title, PACKAGE_SLUG_MAX);

/** HU-CRU-10 · criterio 2: `base`, `base-2`, `base-3`… sin pasar el máximo. */
export const slugCandidate = (base: string, n: number): string => {
  if (n < 2) return base;
  const suffix = `-${n}`;
  return `${base.slice(0, PACKAGE_SLUG_MAX - suffix.length).replace(/-+$/, '')}${suffix}`;
};

/** SEO precargado: título y resumen recortados al máximo. */
export const defaultMetaTitle = (title: string): string =>
  title.trim().slice(0, PACKAGE_META_TITLE_MAX).trim();
export const defaultMetaDescription = (summary: string): string =>
  summary.trim().replace(/\s+/g, ' ').slice(0, PACKAGE_META_DESCRIPTION_MAX).trim();

/** Estado que ve el usuario (D-17). */
export const PACKAGE_VISIBLE_STATUSES = ['PUBLISHED', 'INACTIVE', 'TRASHED'] as const;
export type PackageVisibleStatus = (typeof PACKAGE_VISIBLE_STATUSES)[number];
