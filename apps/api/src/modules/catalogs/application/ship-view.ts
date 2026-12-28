import type { MediaFile as MediaView } from '@atlas/shared';
import type { MediaLookupService } from '../../media/application/media-lookup.service.js';
import type { ShipRecord } from '../domain/ship.js';

/** Barco con las fotos de su galería listas para mostrar (las que sigan en la biblioteca). */
export interface ShipView extends ShipRecord {
  gallery: { media: MediaView; isCover: boolean }[];
}

/** Resuelve las fotos de varios barcos en una sola consulta al servicio público de `media`. */
export const attachGalleries = async (
  media: MediaLookupService,
  ships: ShipRecord[],
): Promise<ShipView[]> => {
  const views = await media.findViews(ships.flatMap((ship) => ship.images.map((i) => i.mediaId)));
  return ships.map((ship) => ({
    ...ship,
    gallery: ship.images.flatMap((image) => {
      const view = views.get(image.mediaId);
      return view ? [{ media: view, isCover: image.isCover }] : [];
    }),
  }));
};

export const attachGallery = async (
  media: MediaLookupService,
  ship: ShipRecord,
): Promise<ShipView> => (await attachGalleries(media, [ship]))[0] as ShipView;
