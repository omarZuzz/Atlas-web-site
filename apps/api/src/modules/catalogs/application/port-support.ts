import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { countryName, portGalleryMessage, type MediaFile as MediaView } from '@atlas/shared';
import { DuplicateEntryError } from '../../../shared/persistence/persistence-errors.js';
import type { MediaLookupService } from '../../media/application/media-lookup.service.js';
import type { PortData, PortRecord, PortRepository } from '../domain/port.js';
import { PORT_MESSAGES } from './catalog-messages.js';
import { checkMediaFiles } from '../../media/application/media-checks.js';

export interface PortView extends PortRecord {
  images: MediaView[];
}

export const attachPortImages = async (
  media: MediaLookupService,
  ports: PortRecord[],
): Promise<PortView[]> => {
  const views = await media.findViews(ports.flatMap((port) => port.mediaIds));
  return ports.map((port) => ({
    ...port,
    images: port.mediaIds.flatMap((id) => {
      const view = views.get(id);
      return view ? [view] : [];
    }),
  }));
};

export const attachPortImagesOne = async (
  media: MediaLookupService,
  port: PortRecord,
): Promise<PortView> => (await attachPortImages(media, [port]))[0] as PortView;

export const findPortOrFail = async (ports: PortRepository, id: string): Promise<PortRecord> => {
  const port = await ports.findById(id);
  if (!port) throw new NotFoundException(PORT_MESSAGES.notFound);
  return port;
};

const duplicateError = (port: { name: string; countryCode: string }) =>
  new ConflictException(PORT_MESSAGES.duplicate(port.name, countryName(port.countryCode)));

export interface PreparePortOptions {
  excludeId?: string;
  /**
   * D-88: la importación desde Excel (HU-CRU-54) crea el puerto sin fotos; se suben después en
   * Catálogos → Puertos, donde el formulario vuelve a exigir el mínimo.
   */
  allowWithoutImages?: boolean;
}

/** Nombre único junto al país (409 nombrando el existente) y de 1 a 5 fotos (422). */
export const preparePort = async (
  ports: PortRepository,
  media: MediaLookupService,
  input: PortData,
  { excludeId, allowWithoutImages = false }: PreparePortOptions = {},
): Promise<PortData> => {
  const data: PortData = {
    ...input,
    name: input.name.trim(),
    countryCode: input.countryCode.toUpperCase(),
    shortDescription: input.shortDescription?.trim() || null,
    mapUrl: input.mapUrl?.trim() || null,
  };
  if (new Set(data.mediaIds).size !== data.mediaIds.length) {
    throw new BadRequestException(PORT_MESSAGES.duplicatedImage);
  }
  const countIssue =
    allowWithoutImages && data.mediaIds.length === 0
      ? null
      : portGalleryMessage(data.mediaIds.length);
  if (countIssue) throw new UnprocessableEntityException(countIssue);
  const existing = await ports.findByNameAndCountry(data.name, data.countryCode);
  if (existing && existing.id !== excludeId) throw duplicateError(existing);
  await checkMediaFiles(media, data.mediaIds, 'photo', {
    notFound: PORT_MESSAGES.imageNotFound,
    profile: PORT_MESSAGES.imageProfile,
  });
  return data;
};

export const rethrowPortDuplicate =
  (data: PortData) =>
  (error: unknown): never => {
    if (error instanceof DuplicateEntryError) throw duplicateError(data);
    throw error;
  };

export const portSnapshot = (port: PortRecord) => ({
  name: port.name,
  countryCode: port.countryCode,
  shortDescription: port.shortDescription,
  mapUrl: port.mapUrl,
  mediaIds: [...port.mediaIds],
  isActive: port.isActive,
});
