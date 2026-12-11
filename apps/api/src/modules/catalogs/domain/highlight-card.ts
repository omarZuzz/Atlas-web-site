/** HU-CRU-20 · Tarjeta de "Lo mejor del viaje" (`highlight_cards`). */
export interface HighlightCardData {
  mediaId: string;
  title: string;
  description: string | null;
  /** Reutilizable en otros paquetes. */
  isLibrary: boolean;
}

export interface HighlightCardRecord extends HighlightCardData {
  id: string;
}

export interface HighlightCardRepository {
  /** Tarjetas de la biblioteca, por título; `search` filtra por parte del título. */
  listLibrary(search: string | undefined, take: number): Promise<HighlightCardRecord[]>;
  findById(id: string): Promise<HighlightCardRecord | null>;
  findManyByIds(ids: readonly string[]): Promise<HighlightCardRecord[]>;
  create(data: HighlightCardData): Promise<HighlightCardRecord>;
  update(id: string, data: HighlightCardData): Promise<HighlightCardRecord>;
  /** Borra la tarjeta; lanza `ReferencedEntryError` si algún paquete todavía la usa. */
  delete(id: string): Promise<void>;
}

export const HIGHLIGHT_CARD_REPOSITORY = Symbol('HIGHLIGHT_CARD_REPOSITORY');
