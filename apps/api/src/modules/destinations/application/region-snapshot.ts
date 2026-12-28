import type { RegionRecord } from '../domain/region.js';

/** Lo que se guarda en la auditoría de una región. */
export const regionSnapshot = (region: RegionRecord) => ({
  name: region.name,
  slug: region.slug,
  sortOrder: region.sortOrder,
  isActive: region.isActive,
});
