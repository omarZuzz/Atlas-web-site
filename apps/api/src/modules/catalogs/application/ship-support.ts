import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  fitsMediaProfile,
  galleryCountMessage,
  SHIP_DESCRIPTION_MAX,
  toBusinessDate,
  tonnageRequired,
  visibleTextLength,
} from '@atlas/shared';
import { DuplicateEntryError } from '../../../shared/persistence/persistence-errors.js';
import type { MediaLookupService } from '../../media/application/media-lookup.service.js';
import type { CruiseLineRepository } from '../domain/cruise-line.js';
import type { PlainTextSanitizer } from '../../../shared/text/plain-text-sanitizer.js';
import type { ShipData, ShipRecord, ShipRepository } from '../domain/ship.js';
import { SHIP_MESSAGES } from './catalog-messages.js';

export const findShipOrFail = async (ships: ShipRepository, id: string): Promise<ShipRecord> => {
  const ship = await ships.findById(id);
  if (!ship) throw new NotFoundException(SHIP_MESSAGES.notFound);
  return ship;
};

export interface ShipRuleDeps {
  ships: ShipRepository;
  lines: CruiseLineRepository;
  media: MediaLookupService;
  sanitizer: PlainTextSanitizer;
}

/**
 * Reglas de HU-CRU-02 que el DTO no puede ver: naviera activa (al crear o al cambiarla), nombre
 * único en la naviera, descripción saneada de hasta 1.500 caracteres visibles, años contra el año
 * en curso (America/Santiago) y galería de 4 a 12 fotos con una sola portada.
 */
export const prepareShip = async (
  deps: ShipRuleDeps,
  input: ShipData,
  now: Date,
  before?: ShipRecord,
): Promise<ShipData> => {
  const data: ShipData = {
    ...input,
    name: input.name.trim(),
    description: deps.sanitizer.sanitize(input.description),
    videoUrl: input.videoUrl?.trim() || null,
    flag: input.flag?.trim() || null,
  };
  checkDescription(data.description);
  checkYears(data, Number(toBusinessDate(now).slice(0, 4)));
  if (data.tonnage === null && tonnageRequired(data.cruiseType)) {
    throw new BadRequestException(SHIP_MESSAGES.tonnageRequired);
  }
  checkGalleryShape(data);

  const line = await deps.lines.findById(data.cruiseLineId);
  if (!line) throw new UnprocessableEntityException(SHIP_MESSAGES.cruiseLineNotFound);
  const lineChanged = before?.cruiseLineId !== data.cruiseLineId;
  if (lineChanged && !line.isActive) {
    throw new UnprocessableEntityException(SHIP_MESSAGES.cruiseLineInactive);
  }
  if (await deps.ships.nameTaken(data.cruiseLineId, data.name, before?.id)) {
    throw new ConflictException(SHIP_MESSAGES.duplicateName);
  }
  await checkGalleryMedia(deps.media, data);
  return data;
};

const checkDescription = (description: string): void => {
  if (!description) throw new BadRequestException(SHIP_MESSAGES.descriptionEmpty);
  const length = visibleTextLength(description);
  if (length > SHIP_DESCRIPTION_MAX) {
    throw new BadRequestException(SHIP_MESSAGES.descriptionTooLong(SHIP_DESCRIPTION_MAX, length));
  }
};

const checkYears = (data: ShipData, currentYear: number): void => {
  if (data.yearBuilt > currentYear) {
    throw new BadRequestException(SHIP_MESSAGES.yearBuiltFuture(currentYear));
  }
  if (data.yearRenovated === null) return;
  if (data.yearRenovated > currentYear) {
    throw new BadRequestException(SHIP_MESSAGES.yearRenovatedFuture(currentYear));
  }
  if (data.yearRenovated < data.yearBuilt) {
    throw new BadRequestException(SHIP_MESSAGES.yearRenovatedBefore);
  }
};

const checkGalleryShape = ({ images }: ShipData): void => {
  if (new Set(images.map((image) => image.mediaId)).size !== images.length) {
    throw new BadRequestException(SHIP_MESSAGES.duplicatedImage);
  }
  const countIssue = galleryCountMessage(images.length);
  if (countIssue) throw new UnprocessableEntityException(countIssue);
  if (images.filter((image) => image.isCover).length !== 1) {
    throw new UnprocessableEntityException(SHIP_MESSAGES.coverCount);
  }
};

const checkGalleryMedia = async (media: MediaLookupService, { images }: ShipData) => {
  const views = await media.findViews(images.map((image) => image.mediaId));
  const missing = images.filter((image) => !views.has(image.mediaId)).length;
  if (missing > 0) throw new UnprocessableEntityException(SHIP_MESSAGES.imageNotFound(missing));
  const wrong = [...views.values()].filter((view) => !fitsMediaProfile(view, 'photo')).length;
  if (wrong > 0) throw new UnprocessableEntityException(SHIP_MESSAGES.imageProfile(wrong));
};

export const rethrowShipDuplicate = (error: unknown): never => {
  if (error instanceof DuplicateEntryError) {
    throw new ConflictException(SHIP_MESSAGES.duplicateName);
  }
  throw error;
};

/** Lo que se guarda en la auditoría de un barco. */
export const shipSnapshot = (ship: ShipRecord) => ({
  cruiseLineId: ship.cruiseLineId,
  name: ship.name,
  description: ship.description,
  videoUrl: ship.videoUrl,
  yearBuilt: ship.yearBuilt,
  yearRenovated: ship.yearRenovated,
  cruiseType: ship.cruiseType,
  tonnage: ship.tonnage,
  maxPassengers: ship.maxPassengers,
  totalCabins: ship.totalCabins,
  crew: ship.crew,
  lengthFt: ship.lengthFt,
  beamFt: ship.beamFt,
  flag: ship.flag,
  isActive: ship.isActive,
  images: ship.images.map((image) => ({ ...image })),
});
