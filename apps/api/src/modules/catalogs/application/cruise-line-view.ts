import type { MediaFile as MediaView } from '@atlas/shared';
import type { MediaLookupService } from '../../media/application/media-lookup.service.js';
import type { CruiseLineRecord } from '../domain/cruise-line.js';

/** Naviera con su logo listo para mostrar. */
export interface CruiseLineView extends CruiseLineRecord {
  logo: MediaView | null;
}

/** Resuelve los logos de varias navieras en una sola consulta al servicio público de `media`. */
export const attachLogos = async (
  media: MediaLookupService,
  lines: CruiseLineRecord[],
): Promise<CruiseLineView[]> => {
  const logos = await media.findViews(lines.map((line) => line.logoMediaId));
  return lines.map((line) => ({ ...line, logo: logos.get(line.logoMediaId) ?? null }));
};

export const attachLogo = async (
  media: MediaLookupService,
  line: CruiseLineRecord,
): Promise<CruiseLineView> => (await attachLogos(media, [line]))[0] as CruiseLineView;
