import type { MediaFile as MediaFileResponse } from '@atlas/shared';
import type { MediaFile } from '../domain/media-file.js';

/** No expone `storageKey` ni quién lo subió. */
export const toMediaResponse = (media: MediaFile): MediaFileResponse => ({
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
