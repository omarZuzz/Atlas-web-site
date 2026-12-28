import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { fitsMediaProfile, type MediaFile as MediaView } from '@atlas/shared';
import { DuplicateEntryError } from '../../../shared/persistence/persistence-errors.js';
import type { MediaLookupService } from '../../media/application/media-lookup.service.js';
import type {
  CabinCategoryData,
  CabinCategoryRecord,
  CabinCategoryRepository,
} from '../domain/cabin-category.js';
import type { ShipRecord, ShipRepository } from '../domain/ship.js';
import { CABIN_CATEGORY_MESSAGES, SHIP_MESSAGES } from './catalog-messages.js';

/** Categoría con su foto lista para mostrar. */
export interface CabinCategoryView extends CabinCategoryRecord {
  media: MediaView | null;
}

export const attachCabinPhotos = async (
  media: MediaLookupService,
  categories: CabinCategoryRecord[],
): Promise<CabinCategoryView[]> => {
  const ids = categories.flatMap((c) => (c.mediaId ? [c.mediaId] : []));
  const views = await media.findViews(ids);
  return categories.map((c) => ({
    ...c,
    media: c.mediaId ? (views.get(c.mediaId) ?? null) : null,
  }));
};

export const attachCabinPhoto = async (
  media: MediaLookupService,
  category: CabinCategoryRecord,
): Promise<CabinCategoryView> =>
  (await attachCabinPhotos(media, [category]))[0] as CabinCategoryView;

export const findShipForCabinsOrFail = async (
  ships: ShipRepository,
  shipId: string,
): Promise<ShipRecord> => {
  const ship = await ships.findById(shipId);
  if (!ship) throw new NotFoundException(SHIP_MESSAGES.notFound);
  return ship;
};

/** La categoría debe ser del barco de la ruta: si no, 404 (no se revela la de otro barco). */
export const findCabinOrFail = async (
  cabins: CabinCategoryRepository,
  shipId: string,
  id: string,
): Promise<CabinCategoryRecord> => {
  const category = await cabins.findById(id);
  if (!category || category.shipId !== shipId) {
    throw new NotFoundException(CABIN_CATEGORY_MESSAGES.notFound);
  }
  return category;
};

/** Nombre único en el barco (409), tamaño máximo ≥ mínimo (400) y foto con perfil `photo` (422). */
export const prepareCabinCategory = async (
  cabins: CabinCategoryRepository,
  media: MediaLookupService,
  shipId: string,
  input: CabinCategoryData,
  excludeId?: string,
): Promise<CabinCategoryData> => {
  const data: CabinCategoryData = {
    ...input,
    name: input.name.trim(),
    description: input.description?.trim() || null,
  };
  if (
    data.sizeMinM2 !== null &&
    data.sizeMaxM2 !== null &&
    Number(data.sizeMaxM2) < Number(data.sizeMinM2)
  ) {
    throw new BadRequestException(CABIN_CATEGORY_MESSAGES.sizeOrder);
  }
  if (await cabins.nameTaken(shipId, data.name, excludeId)) {
    throw new ConflictException(CABIN_CATEGORY_MESSAGES.duplicateName);
  }
  if (data.mediaId) {
    const photo = (await media.findViews([data.mediaId])).get(data.mediaId);
    if (!photo) throw new UnprocessableEntityException(CABIN_CATEGORY_MESSAGES.photoNotFound);
    if (!fitsMediaProfile(photo, 'photo')) {
      throw new UnprocessableEntityException(CABIN_CATEGORY_MESSAGES.photoProfile);
    }
  }
  return data;
};

export const rethrowCabinDuplicate = (error: unknown): never => {
  if (error instanceof DuplicateEntryError) {
    throw new ConflictException(CABIN_CATEGORY_MESSAGES.duplicateName);
  }
  throw error;
};

export const cabinSnapshot = (category: CabinCategoryRecord) => ({
  shipId: category.shipId,
  name: category.name,
  description: category.description,
  sizeMinM2: category.sizeMinM2,
  sizeMaxM2: category.sizeMaxM2,
  mediaId: category.mediaId,
  sortOrder: category.sortOrder,
  isActive: category.isActive,
});
