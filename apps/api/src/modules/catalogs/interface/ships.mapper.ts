import type { CabinCategoryView } from '../application/cabin-category-support.js';
import type { ShipView } from '../application/ship-view.js';
import type { CabinCategoryDto, ShipDto, ShipSummaryDto } from './ships-response.dto.js';

export const toShipSummaryDto = (ship: ShipView): ShipSummaryDto => ({
  id: ship.id,
  name: ship.name,
  cruiseLine: { id: ship.cruiseLineId, name: ship.cruiseLineName, isActive: ship.cruiseLineActive },
  cruiseType: ship.cruiseType,
  cover: ship.gallery.find((image) => image.isCover)?.media ?? null,
  imageCount: ship.gallery.length,
  activeCabinCategoryCount: ship.activeCabinCategoryCount,
  spaceRatio: ship.spaceRatio,
  isActive: ship.isActive,
  updatedAt: ship.updatedAt.toISOString(),
});

export const toShipDto = (ship: ShipView): ShipDto => ({
  ...toShipSummaryDto(ship),
  description: ship.description,
  videoUrl: ship.videoUrl,
  yearBuilt: ship.yearBuilt,
  yearRenovated: ship.yearRenovated,
  tonnage: ship.tonnage,
  maxPassengers: ship.maxPassengers,
  totalCabins: ship.totalCabins,
  crew: ship.crew,
  lengthFt: ship.lengthFt,
  beamFt: ship.beamFt,
  flag: ship.flag,
  images: ship.gallery.map((image) => ({ media: image.media, isCover: image.isCover })),
});

export const toCabinCategoryDto = (category: CabinCategoryView): CabinCategoryDto => ({
  id: category.id,
  shipId: category.shipId,
  name: category.name,
  description: category.description,
  sizeMinM2: category.sizeMinM2,
  sizeMaxM2: category.sizeMaxM2,
  media: category.media,
  sortOrder: category.sortOrder,
  isActive: category.isActive,
  updatedAt: category.updatedAt.toISOString(),
});
