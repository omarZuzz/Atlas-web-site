import type { PortView } from '../application/port-support.js';
import type { PortDto } from './ports-response.dto.js';

export const toPortDto = (port: PortView): PortDto => ({
  id: port.id,
  name: port.name,
  countryCode: port.countryCode,
  shortDescription: port.shortDescription,
  mapUrl: port.mapUrl,
  images: port.images,
  isActive: port.isActive,
  updatedAt: port.updatedAt.toISOString(),
});
