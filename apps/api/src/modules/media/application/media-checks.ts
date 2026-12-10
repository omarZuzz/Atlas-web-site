import { UnprocessableEntityException } from '@nestjs/common';
import { fitsMediaProfile, type MediaProfile } from '@atlas/shared';
import type { MediaLookupService } from '../../media/application/media-lookup.service.js';

/** Todos los archivos existen en la biblioteca y cumplen el perfil (422 con la cantidad). */
export const checkMediaFiles = async (
  media: MediaLookupService,
  ids: readonly string[],
  profile: MediaProfile,
  messages: { notFound: (count: number) => string; profile: (count: number) => string },
): Promise<void> => {
  const views = await media.findViews([...ids]);
  const missing = ids.filter((id) => !views.has(id)).length;
  if (missing > 0) throw new UnprocessableEntityException(messages.notFound(missing));
  const wrong = [...views.values()].filter((view) => !fitsMediaProfile(view, profile)).length;
  if (wrong > 0) throw new UnprocessableEntityException(messages.profile(wrong));
};
