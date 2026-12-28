import { Inject, Injectable } from '@nestjs/common';
import { ReferencedEntryError } from '../../../shared/persistence/persistence-errors.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import {
  HIGHLIGHT_CARD_REPOSITORY,
  type HighlightCardRecord,
  type HighlightCardRepository,
} from '../domain/highlight-card.js';
import { CatalogUsageRegistry } from './catalog-usage.registry.js';
import { attachHighlightCards, type HighlightCardView } from './highlight-card-support.js';

/** Servicio público de `catalogs` para que `packages` lea y limpie sus tarjetas (HU-CRU-20). */
@Injectable()
export class HighlightCardsService {
  constructor(
    @Inject(HIGHLIGHT_CARD_REPOSITORY) private readonly cards: HighlightCardRepository,
    private readonly media: MediaLookupService,
    private readonly usage: CatalogUsageRegistry,
  ) {}

  findManyByIds(ids: readonly string[]): Promise<HighlightCardRecord[]> {
    return ids.length === 0 ? Promise.resolve([]) : this.cards.findManyByIds([...new Set(ids)]);
  }

  /** Tarjetas en el orden pedido, con imagen y uso. */
  async views(ids: readonly string[]): Promise<HighlightCardView[]> {
    const found = new Map((await this.findManyByIds(ids)).map((card) => [card.id, card]));
    const ordered = ids.flatMap((id) => {
      const card = found.get(id);
      return card ? [card] : [];
    });
    return attachHighlightCards(this.media, this.usage, ordered);
  }

  /**
   * Borra las tarjetas que no son de la biblioteca y ya ningún paquete usa (propuesta 3 del plan
   * del módulo 06). Si alguna sigue en uso, se deja.
   */
  async deleteUnused(ids: readonly string[]): Promise<void> {
    for (const card of await this.findManyByIds(ids)) {
      if (card.isLibrary) continue;
      if ((await this.usage.count('highlight_card', card.id)) > 0) continue;
      await this.cards.delete(card.id).catch((error: unknown) => {
        if (!(error instanceof ReferencedEntryError)) throw error;
      });
    }
  }
}
