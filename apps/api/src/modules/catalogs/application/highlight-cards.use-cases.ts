import { Inject, Injectable } from '@nestjs/common';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { MediaLookupService } from '../../media/application/media-lookup.service.js';
import {
  HIGHLIGHT_CARD_REPOSITORY,
  type HighlightCardData,
  type HighlightCardRepository,
} from '../domain/highlight-card.js';
import { CatalogUsageRegistry } from './catalog-usage.registry.js';
import {
  attachHighlightCards,
  findHighlightCardOrFail,
  highlightCardSnapshot,
  prepareHighlightCard,
  type HighlightCardView,
} from './highlight-card-support.js';

const LIBRARY_TAKE = 50;

/** HU-CRU-20 · criterio 1: tarjetas de la biblioteca para agregar al paquete. */
@Injectable()
export class ListHighlightLibraryUseCase {
  constructor(
    @Inject(HIGHLIGHT_CARD_REPOSITORY) private readonly cards: HighlightCardRepository,
    private readonly media: MediaLookupService,
    private readonly usage: CatalogUsageRegistry,
  ) {}

  async execute(search?: string): Promise<HighlightCardView[]> {
    const cards = await this.cards.listLibrary(search?.trim() || undefined, LIBRARY_TAKE);
    return attachHighlightCards(this.media, this.usage, cards);
  }
}

/** Una tarjeta con su imagen y cuántos paquetes la usan (criterio 4). */
@Injectable()
export class GetHighlightCardUseCase {
  constructor(
    @Inject(HIGHLIGHT_CARD_REPOSITORY) private readonly cards: HighlightCardRepository,
    private readonly media: MediaLookupService,
    private readonly usage: CatalogUsageRegistry,
  ) {}

  async execute(id: string): Promise<HighlightCardView> {
    const card = await findHighlightCardOrFail(this.cards, id);
    return (await attachHighlightCards(this.media, this.usage, [card]))[0] as HighlightCardView;
  }
}

/** HU-CRU-20: crea una tarjeta (de la biblioteca o solo para un paquete). */
@Injectable()
export class CreateHighlightCardUseCase {
  constructor(
    @Inject(HIGHLIGHT_CARD_REPOSITORY) private readonly cards: HighlightCardRepository,
    private readonly media: MediaLookupService,
    private readonly usage: CatalogUsageRegistry,
    private readonly audit: AuditService,
  ) {}

  async execute(input: HighlightCardData, actor: ActorContext): Promise<HighlightCardView> {
    const data = await prepareHighlightCard(this.media, input);
    const card = await this.cards.create(data);
    await this.audit.record({
      userId: actor.actorId,
      action: 'highlight_card.create',
      entity: 'highlight_cards',
      entityId: card.id,
      after: highlightCardSnapshot(data),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return (await attachHighlightCards(this.media, this.usage, [card]))[0] as HighlightCardView;
  }
}

/**
 * HU-CRU-20 · criterio 4: edita la tarjeta en todos los paquetes que la usan (el panel avisa
 * cuántos antes de guardar).
 */
@Injectable()
export class UpdateHighlightCardUseCase {
  constructor(
    @Inject(HIGHLIGHT_CARD_REPOSITORY) private readonly cards: HighlightCardRepository,
    private readonly media: MediaLookupService,
    private readonly usage: CatalogUsageRegistry,
    private readonly audit: AuditService,
  ) {}

  async execute(
    id: string,
    input: HighlightCardData,
    actor: ActorContext,
  ): Promise<HighlightCardView> {
    const before = await findHighlightCardOrFail(this.cards, id);
    const data = await prepareHighlightCard(this.media, input, before.mediaId);
    const card = await this.cards.update(id, data);
    await this.audit.record({
      userId: actor.actorId,
      action: 'highlight_card.update',
      entity: 'highlight_cards',
      entityId: id,
      before: highlightCardSnapshot(before),
      after: highlightCardSnapshot(data),
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return (await attachHighlightCards(this.media, this.usage, [card]))[0] as HighlightCardView;
  }
}
