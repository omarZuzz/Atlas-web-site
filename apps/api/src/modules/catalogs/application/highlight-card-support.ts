import { NotFoundException } from '@nestjs/common';
import type { MediaFile } from '@atlas/shared';
import { checkMediaFiles } from '../../media/application/media-checks.js';
import type { MediaLookupService } from '../../media/application/media-lookup.service.js';
import type {
  HighlightCardData,
  HighlightCardRecord,
  HighlightCardRepository,
} from '../domain/highlight-card.js';
import type { CatalogUsageRegistry } from './catalog-usage.registry.js';
import { HIGHLIGHT_CARD_MESSAGES as M } from './catalog-messages.js';

export interface HighlightCardView extends HighlightCardRecord {
  image: MediaFile | null;
  usageCount: number;
}

export const findHighlightCardOrFail = async (
  cards: HighlightCardRepository,
  id: string,
): Promise<HighlightCardRecord> => {
  const card = await cards.findById(id);
  if (!card) throw new NotFoundException(M.notFound);
  return card;
};

/** Normaliza los textos y exige una imagen cuadrada de al menos 400 px (perfil `square`). */
export const prepareHighlightCard = async (
  media: MediaLookupService,
  input: HighlightCardData,
  currentMediaId?: string,
): Promise<HighlightCardData> => {
  const data: HighlightCardData = {
    mediaId: input.mediaId,
    title: input.title.trim().replace(/\s+/g, ' '),
    description: input.description?.trim() || null,
    isLibrary: input.isLibrary,
  };
  if (data.mediaId !== currentMediaId) {
    await checkMediaFiles(media, [data.mediaId], 'square', {
      notFound: M.imageNotFound,
      profile: M.imageProfile,
    });
  }
  return data;
};

export const attachHighlightCards = async (
  media: MediaLookupService,
  usage: CatalogUsageRegistry,
  cards: readonly HighlightCardRecord[],
): Promise<HighlightCardView[]> => {
  const [views, counts] = await Promise.all([
    media.findViews(cards.map((card) => card.mediaId)),
    Promise.all(cards.map((card) => usage.count('highlight_card', card.id))),
  ]);
  return cards.map((card, index) => ({
    ...card,
    image: views.get(card.mediaId) ?? null,
    usageCount: counts[index] ?? 0,
  }));
};

export const highlightCardSnapshot = (card: HighlightCardData) => ({ ...card });
