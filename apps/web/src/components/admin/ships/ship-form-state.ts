import {
  MEASURE_PATTERN,
  SHIP_DESCRIPTION_MAX,
  SHIP_FIRST_YEAR,
  SHIP_GALLERY,
  VIDEO_URL_PATTERN,
  galleryCountMessage,
  tonnageRequired,
  visibleTextLength,
  type CruiseType,
  type MediaFile,
  type SaveShipRequest,
  type Ship,
} from '@atlas/shared';
import { amountToInput, normalizeAmount } from '@/lib/money-input';
import { moveItem } from '@/components/admin/catalog/sortable-state';

export const SHIP_NAME_MAX = 120;
export const SHIP_FLAG_MAX = 80;

export interface GalleryItem {
  media: MediaFile;
  isCover: boolean;
}

export interface ShipDraft {
  cruiseLineId: string;
  name: string;
  description: string;
  videoUrl: string;
  yearBuilt: string;
  yearRenovated: string;
  /** D-86: marítimo o fluvial; decide si el tonelaje es obligatorio. */
  cruiseType: CruiseType;
  tonnage: string;
  maxPassengers: string;
  totalCabins: string;
  crew: string;
  lengthFt: string;
  beamFt: string;
  flag: string;
  gallery: GalleryItem[];
}

export type ShipFieldError =
  'required' | 'tooLong' | 'year' | 'yearOrder' | 'positive' | 'measure' | 'videoUrl';
export type ShipErrors = Partial<
  Record<Exclude<keyof ShipDraft, 'gallery' | 'cruiseType'>, ShipFieldError>
> & {
  /** Mensaje de la API compartido ("Faltan 1 foto(s): el mínimo es 4.") o portada. */
  gallery?: string;
};

const intToInput = (value: number | null | undefined) =>
  value === null || value === undefined ? '' : String(value);

export const toShipDraft = (ship?: Ship): ShipDraft => ({
  cruiseLineId: ship?.cruiseLine.id ?? '',
  name: ship?.name ?? '',
  description: ship?.description ?? '',
  videoUrl: ship?.videoUrl ?? '',
  yearBuilt: intToInput(ship?.yearBuilt),
  yearRenovated: intToInput(ship?.yearRenovated),
  cruiseType: ship?.cruiseType ?? 'MARITIME',
  tonnage: intToInput(ship?.tonnage),
  maxPassengers: intToInput(ship?.maxPassengers),
  totalCabins: intToInput(ship?.totalCabins),
  crew: intToInput(ship?.crew),
  lengthFt: amountToInput(ship?.lengthFt ?? null),
  beamFt: amountToInput(ship?.beamFt ?? null),
  flag: ship?.flag ?? '',
  gallery: ship?.images.map((image) => ({ media: image.media, isCover: image.isCover })) ?? [],
});

const INT_PATTERN = /^\d+$/;
const parseInt10 = (value: string) => (INT_PATTERN.test(value.trim()) ? Number(value) : NaN);

const positiveError = (value: string, required: boolean): ShipFieldError | undefined => {
  if (!value.trim()) return required ? 'required' : undefined;
  const n = parseInt10(value);
  return Number.isInteger(n) && n > 0 ? undefined : 'positive';
};

const measureError = (value: string): ShipFieldError | undefined =>
  value.trim() && !MEASURE_PATTERN.test(normalizeAmount(value)) ? 'measure' : undefined;

/** Ratio que calculará la base, para mostrarlo mientras se escribe (`ROUND(tn / pax)`). */
export const previewSpaceRatio = (draft: ShipDraft): number | null => {
  const tonnage = parseInt10(draft.tonnage);
  const passengers = parseInt10(draft.maxPassengers);
  return tonnage > 0 && passengers > 0 ? Math.round(tonnage / passengers) : null;
};

/** Las mismas reglas del DTO y del caso de uso de la API (HU-CRU-02). */
export const validateShip = (draft: ShipDraft, currentYear: number): ShipErrors => {
  const errors: ShipErrors = {};
  if (!draft.cruiseLineId) errors.cruiseLineId = 'required';
  const name = draft.name.trim();
  if (!name) errors.name = 'required';
  else if (name.length > SHIP_NAME_MAX) errors.name = 'tooLong';
  if (!draft.description.trim()) errors.description = 'required';
  else if (visibleTextLength(draft.description) > SHIP_DESCRIPTION_MAX) {
    errors.description = 'tooLong';
  }
  if (draft.videoUrl.trim() && !VIDEO_URL_PATTERN.test(draft.videoUrl.trim())) {
    errors.videoUrl = 'videoUrl';
  }

  const built = parseInt10(draft.yearBuilt);
  if (!draft.yearBuilt.trim()) errors.yearBuilt = 'required';
  else if (!(built >= SHIP_FIRST_YEAR && built <= currentYear)) errors.yearBuilt = 'year';
  if (draft.yearRenovated.trim()) {
    const renovated = parseInt10(draft.yearRenovated);
    if (!(renovated >= SHIP_FIRST_YEAR && renovated <= currentYear)) errors.yearRenovated = 'year';
    else if (!errors.yearBuilt && renovated < built) errors.yearRenovated = 'yearOrder';
  }

  const checks = [
    ['tonnage', positiveError(draft.tonnage, tonnageRequired(draft.cruiseType))],
    ['maxPassengers', positiveError(draft.maxPassengers, true)],
    ['totalCabins', positiveError(draft.totalCabins, false)],
    ['crew', positiveError(draft.crew, false)],
    ['lengthFt', measureError(draft.lengthFt)],
    ['beamFt', measureError(draft.beamFt)],
  ] as const;
  for (const [field, error] of checks) if (error) errors[field] = error;
  if (draft.flag.trim().length > SHIP_FLAG_MAX) errors.flag = 'tooLong';

  const galleryIssue = galleryCountMessage(draft.gallery.length);
  if (galleryIssue) errors.gallery = galleryIssue;
  else if (draft.gallery.filter((item) => item.isCover).length !== 1) errors.gallery = 'cover';
  return errors;
};

const intOrNull = (value: string) => (value.trim() ? Number(value) : null);
const measureOrNull = (value: string) => (value.trim() ? normalizeAmount(value) : null);

export const toShipRequest = (draft: ShipDraft): SaveShipRequest => ({
  cruiseLineId: draft.cruiseLineId,
  name: draft.name.trim(),
  description: draft.description.trim(),
  videoUrl: draft.videoUrl.trim() || null,
  yearBuilt: Number(draft.yearBuilt),
  yearRenovated: intOrNull(draft.yearRenovated),
  cruiseType: draft.cruiseType,
  tonnage: intOrNull(draft.tonnage),
  maxPassengers: Number(draft.maxPassengers),
  totalCabins: intOrNull(draft.totalCabins),
  crew: intOrNull(draft.crew),
  lengthFt: measureOrNull(draft.lengthFt),
  beamFt: measureOrNull(draft.beamFt),
  flag: draft.flag.trim() || null,
  images: draft.gallery.map((item) => ({ mediaId: item.media.id, isCover: item.isCover })),
});

// ─── Galería ───

export type GalleryAddResult = { gallery: GalleryItem[] } | { error: 'duplicate' | 'full' };

/** La primera foto agregada queda como portada. */
export const addToGallery = (gallery: GalleryItem[], media: MediaFile): GalleryAddResult => {
  if (gallery.some((item) => item.media.id === media.id)) return { error: 'duplicate' };
  if (gallery.length >= SHIP_GALLERY.max) return { error: 'full' };
  return { gallery: [...gallery, { media, isCover: gallery.length === 0 }] };
};

/** Si se quita la portada, la primera foto que queda pasa a serlo. */
export const removeFromGallery = (gallery: GalleryItem[], index: number): GalleryItem[] => {
  const next = gallery.filter((_, i) => i !== index);
  if (next.length > 0 && !next.some((item) => item.isCover)) {
    next[0] = { ...next[0]!, isCover: true };
  }
  return next;
};

export const setGalleryCover = (gallery: GalleryItem[], index: number): GalleryItem[] =>
  gallery.map((item, i) => ({ ...item, isCover: i === index }));

export const moveInGallery = (gallery: GalleryItem[], from: number, to: number) =>
  moveItem(gallery, from, to);
