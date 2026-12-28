import type { MediaFile as MediaView } from '@atlas/shared';
import type { MediaFile } from '../domain/media-file.js';

/** Lo que se muestra de un archivo: no expone `storageKey` ni quién lo subió. */
export const toMediaView = (media: MediaFile): MediaView => ({
  id: media.id,
  url: media.url,
  originalName: media.originalName,
  mimeType: media.mimeType,
  sizeBytes: media.sizeBytes,
  width: media.width,
  height: media.height,
  altText: media.altText,
  createdAt: media.createdAt.toISOString(),
});
