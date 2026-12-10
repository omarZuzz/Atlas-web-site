import { toBusinessDate } from '@atlas/shared';
import type { RegionRecord } from '../domain/region.js';
import { isEventExpired, type SpecialEventRecord } from '../domain/special-event.js';
import type { RegionDto, SpecialEventDto } from './destinations-response.dto.js';

export const toRegionDto = (region: RegionRecord): RegionDto => ({
  id: region.id,
  name: region.name,
  slug: region.slug,
  sortOrder: region.sortOrder,
  isActive: region.isActive,
  updatedAt: region.updatedAt.toISOString(),
});

export const toSpecialEventDto = (
  event: SpecialEventRecord,
  now: Date = new Date(),
): SpecialEventDto => ({
  id: event.id,
  name: event.name,
  slug: event.slug,
  startsOn: event.startsAt ? toBusinessDate(event.startsAt) : null,
  endsOn: event.endsAt ? toBusinessDate(event.endsAt) : null,
  isActive: event.isActive,
  isExpired: isEventExpired(event, now),
  updatedAt: event.updatedAt.toISOString(),
});
