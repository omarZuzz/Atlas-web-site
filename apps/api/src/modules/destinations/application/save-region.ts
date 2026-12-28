import { ConflictException } from '@nestjs/common';
import { DuplicateEntryError } from '../../../shared/persistence/persistence-errors.js';
import type { RegionData, RegionRepository } from '../domain/region.js';
import { REGION_MESSAGES } from './destination-messages.js';
import { resolveSlug } from './resolve-slug.js';

export interface RegionInput {
  name: string;
  slug?: string;
}

/** Normaliza la entrada y rechaza nombre o slug repetidos con 409. */
export const prepareRegion = async (
  regions: RegionRepository,
  input: RegionInput,
  excludeId?: string,
): Promise<RegionData> => {
  const data = { name: input.name.trim(), slug: resolveSlug(input.name, input.slug) };
  const conflict = await regions.findConflict(data, excludeId);
  if (conflict) throw duplicateRegion(conflict);
  return data;
};

const duplicateRegion = (field: 'name' | 'slug') =>
  new ConflictException(
    field === 'name' ? REGION_MESSAGES.duplicateName : REGION_MESSAGES.duplicateSlug,
  );

/** Carrera entre la verificación y el guardado: la base responde con el índice único. */
export const rethrowRegionDuplicate = (error: unknown): never => {
  if (error instanceof DuplicateEntryError) {
    throw duplicateRegion(error.fields.some((f) => f.includes('slug')) ? 'slug' : 'name');
  }
  throw error;
};
