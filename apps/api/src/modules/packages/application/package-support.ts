import {
  NotFoundException,
  UnprocessableEntityException,
  BadRequestException,
} from '@nestjs/common';
import { durationIsValid, slugCandidate } from '@atlas/shared';
import type { CatalogLookupService } from '../../catalogs/application/catalog-lookup.service.js';
import type { DestinationLookupService } from '../../destinations/application/destination-lookup.service.js';
import type { PackageRecord, PackageRepository } from '../domain/package.js';
import { PACKAGE_GENERAL_MESSAGES as M, PACKAGE_MESSAGES } from './package-messages.js';

export const findPackageOrFail = async (
  packages: PackageRepository,
  id: string,
): Promise<PackageRecord> => {
  const found = await packages.findById(id);
  if (!found) throw new NotFoundException(PACKAGE_MESSAGES.notFound);
  return found;
};

/** HU-CRU-10 · criterio 2: `base`, `base-2`, `base-3`… el primero libre. */
export const freeSlug = async (
  packages: PackageRepository,
  base: string,
  excludeId?: string,
): Promise<string> => {
  for (let n = 1; ; n += 1) {
    const candidate = slugCandidate(base, n);
    if (!(await packages.slugTaken(candidate, excludeId))) return candidate;
  }
};

export const checkDuration = (days: number, nights: number): void => {
  if (!durationIsValid(days, nights)) throw new BadRequestException(M.duration(days, nights));
};

export interface PackageLookups {
  catalogs: CatalogLookupService;
  destinations: DestinationLookupService;
}

/** Barco usable en un paquete (D-36); devuelve lo que se copia de él. */
export const requireSelectableShip = async (lookups: PackageLookups, shipId: string) => {
  const ship = await lookups.catalogs.shipForPackage(shipId);
  if (!ship) throw new UnprocessableEntityException(M.shipNotFound);
  if (!ship.selectable) throw new UnprocessableEntityException(M.shipNotSelectable);
  return ship;
};

export const requireActiveRegion = async (lookups: PackageLookups, regionId: string) => {
  const region = await lookups.destinations.region(regionId);
  if (!region) throw new UnprocessableEntityException(M.regionNotFound);
  if (!region.selectable) throw new UnprocessableEntityException(M.regionInactive);
};

export const requireActivePort = async (lookups: PackageLookups, portId: string) => {
  const port = await lookups.catalogs.port(portId);
  if (!port) throw new UnprocessableEntityException(M.portNotFound);
  if (!port.isActive) throw new UnprocessableEntityException(M.portInactive);
};

export const requireSelectableEvent = async (lookups: PackageLookups, eventId: string) => {
  const event = await lookups.destinations.specialEvent(eventId);
  if (!event) throw new UnprocessableEntityException(M.eventNotFound);
  if (!event.selectable) throw new UnprocessableEntityException(M.eventNotSelectable);
};
