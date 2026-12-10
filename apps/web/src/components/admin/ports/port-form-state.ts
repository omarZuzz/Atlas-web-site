import {
  HTTP_URL_PATTERN,
  PORT_DESCRIPTION_MAX,
  PORT_NAME_MAX,
  isCountryCode,
  portGalleryMessage,
  type MediaFile,
  type Port,
  type SavePortRequest,
} from '@atlas/shared';

export interface PortDraft {
  name: string;
  countryCode: string;
  shortDescription: string;
  mapUrl: string;
  images: MediaFile[];
}

export type PortErrors = Partial<
  Record<Exclude<keyof PortDraft, 'images'>, 'required' | 'tooLong' | 'invalid'>
> & {
  /** Mismo mensaje que la API ("Faltan 1 imagen(es): el mínimo es 1."). */
  images?: string;
};

export const toPortDraft = (port?: Port, name = ''): PortDraft => ({
  name: port?.name ?? name,
  countryCode: port?.countryCode ?? '',
  shortDescription: port?.shortDescription ?? '',
  mapUrl: port?.mapUrl ?? '',
  images: port?.images ?? [],
});

/** Las mismas reglas del DTO y del caso de uso de la API (HU-CRU-04). */
export const validatePort = (draft: PortDraft): PortErrors => {
  const errors: PortErrors = {};
  const name = draft.name.trim();
  if (!name) errors.name = 'required';
  else if (name.length > PORT_NAME_MAX) errors.name = 'tooLong';
  if (!draft.countryCode) errors.countryCode = 'required';
  else if (!isCountryCode(draft.countryCode)) errors.countryCode = 'invalid';
  if (draft.shortDescription.trim().length > PORT_DESCRIPTION_MAX) {
    errors.shortDescription = 'tooLong';
  }
  if (draft.mapUrl.trim() && !HTTP_URL_PATTERN.test(draft.mapUrl.trim())) {
    errors.mapUrl = 'invalid';
  }
  const imagesIssue = portGalleryMessage(draft.images.length);
  if (imagesIssue) errors.images = imagesIssue;
  return errors;
};

export const toPortRequest = (draft: PortDraft): SavePortRequest => ({
  name: draft.name.trim(),
  countryCode: draft.countryCode,
  shortDescription: draft.shortDescription.trim() || null,
  mapUrl: draft.mapUrl.trim() || null,
  mediaIds: draft.images.map((media) => media.id),
});
