import type { MediaFile } from '@atlas/shared';
import { moveItem } from './sortable-state';

export type MediaListAddResult = { items: MediaFile[] } | { error: 'duplicate' | 'full' };

/** Agrega al final si no está repetida y hay lugar (carrusel de puertos). */
export const addToMediaList = (
  items: readonly MediaFile[],
  media: MediaFile,
  max: number,
): MediaListAddResult => {
  if (items.some((item) => item.id === media.id)) return { error: 'duplicate' };
  if (items.length >= max) return { error: 'full' };
  return { items: [...items, media] };
};

export const removeFromMediaList = (items: readonly MediaFile[], index: number) =>
  items.filter((_, i) => i !== index);

export const moveInMediaList = (items: readonly MediaFile[], from: number, to: number) =>
  moveItem(items, from, to);
