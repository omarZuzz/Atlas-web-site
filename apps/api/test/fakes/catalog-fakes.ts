import { normalizeForSearch, spaceRatio, type CruiseType } from '@atlas/shared';
import type { CatalogListFilter, CatalogPage } from '../../src/shared/catalog/catalog-list.js';
import type {
  CancellationPolicyData,
  CancellationPolicyRecord,
  CancellationPolicyRepository,
} from '../../src/modules/catalogs/domain/cancellation-policy.js';
import type {
  CruiseLineData,
  CruiseLineRecord,
  CruiseLineRepository,
} from '../../src/modules/catalogs/domain/cruise-line.js';
import type {
  CabinCategoryData,
  CabinCategoryRecord,
  CabinCategoryRepository,
} from '../../src/modules/catalogs/domain/cabin-category.js';
import type {
  ShipData,
  ShipListFilter,
  ShipRecord,
  ShipRepository,
} from '../../src/modules/catalogs/domain/ship.js';
import type {
  PortData,
  PortRecord,
  PortRepository,
} from '../../src/modules/catalogs/domain/port.js';
import type {
  CruiseLineInclusionData,
  CruiseLineInclusionRepository,
  InclusionItemData,
  InclusionItemRecord,
  InclusionItemRepository,
} from '../../src/modules/catalogs/domain/inclusion-item.js';
import type {
  ConditionTemplateRecord,
  ConditionTemplateRepository,
} from '../../src/modules/catalogs/domain/condition-template.js';
import type { MediaFile } from '../../src/modules/media/domain/media-file.js';
import type {
  HighlightCardData,
  HighlightCardRecord,
  HighlightCardRepository,
} from '../../src/modules/catalogs/domain/highlight-card.js';
import { ReferencedEntryError } from '../../src/shared/persistence/persistence-errors.js';
import { sameText } from './destination-fakes.js';
import type { InMemoryMedia } from './media-fakes.js';

const page = <T>(items: T[], { skip, take }: CatalogListFilter): CatalogPage<T> => ({
  items: items.slice(skip, skip + take),
  totalItems: items.length,
});

/** Guarda un archivo en la biblioteca falsa (logo SVG por defecto). */
export const addMedia = (
  media: InMemoryMedia,
  overrides: Partial<Pick<MediaFile, 'mimeType' | 'sizeBytes' | 'width' | 'height'>> = {},
): Promise<MediaFile> =>
  media.create({
    url: '/api/v1/media/files/2026/12/logo.svg',
    storageKey: `media/2026/12/${Math.random().toString(36).slice(2)}.svg`,
    originalName: 'logo.svg',
    mimeType: 'image/svg+xml',
    sizeBytes: 2048,
    width: 10,
    height: 10,
    altText: null,
    uploadedById: 'admin-1',
    ...overrides,
  });

export class InMemoryCruiseLines implements CruiseLineRepository {
  readonly rows = new Map<string, Omit<CruiseLineRecord, 'shipCount'>>();
  /** Barcos por naviera (los barcos llegan en HU-CRU-02). */
  readonly ships = new Map<string, number>();
  private seq = 0;

  private record(id: string): CruiseLineRecord {
    return { ...this.rows.get(id)!, shipCount: this.ships.get(id) ?? 0 };
  }

  list(filter: CatalogListFilter) {
    const items = [...this.rows.keys()]
      .map((id) => this.record(id))
      .filter(
        (l) =>
          (filter.isActive === undefined || l.isActive === filter.isActive) &&
          (!filter.search || l.name.toLowerCase().includes(filter.search.toLowerCase())),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
    return Promise.resolve(page(items, filter));
  }
  listActive() {
    return Promise.resolve(
      [...this.rows.keys()].map((id) => this.record(id)).filter((l) => l.isActive),
    );
  }
  findById(id: string) {
    return Promise.resolve(this.rows.has(id) ? this.record(id) : null);
  }
  nameTaken(name: string, excludeId?: string) {
    return Promise.resolve(
      [...this.rows.values()].some((l) => l.id !== excludeId && sameText(l.name, name)),
    );
  }
  create(data: CruiseLineData) {
    this.seq += 1;
    const id = `line-${this.seq}`;
    this.rows.set(id, { id, isActive: true, updatedAt: new Date(), ...data });
    return Promise.resolve(this.record(id));
  }
  update(id: string, data: CruiseLineData) {
    this.rows.set(id, { ...this.rows.get(id)!, ...data, updatedAt: new Date() });
    return Promise.resolve(this.record(id));
  }
  setActive(id: string, isActive: boolean) {
    this.rows.set(id, { ...this.rows.get(id)!, isActive });
    return Promise.resolve(this.record(id));
  }
  delete(id: string) {
    this.rows.delete(id);
    return Promise.resolve();
  }
}

export class InMemoryCancellationPolicies implements CancellationPolicyRepository {
  readonly rows = new Map<string, CancellationPolicyRecord>();
  private seq = 0;

  listByCruiseLine(cruiseLineId: string) {
    return Promise.resolve([...this.rows.values()].filter((p) => p.cruiseLineId === cruiseLineId));
  }
  findById(id: string) {
    return Promise.resolve(this.rows.get(id) ?? null);
  }
  create(cruiseLineId: string, data: CancellationPolicyData) {
    this.seq += 1;
    const row = { id: `policy-${this.seq}`, cruiseLineId, updatedAt: new Date(), ...data };
    this.rows.set(row.id, row);
    return Promise.resolve(row);
  }
  update(id: string, data: CancellationPolicyData) {
    const row = { ...this.rows.get(id)!, ...data, updatedAt: new Date() };
    this.rows.set(id, row);
    return Promise.resolve(row);
  }
  delete(id: string) {
    this.rows.delete(id);
    return Promise.resolve();
  }
}

/** Ejemplo MSC, menos de 15 noches (HU-CRU-22). */
export const MSC_TIERS = [
  {
    daysBeforeMin: 60,
    daysBeforeMax: null,
    penaltyType: 'FIXED_USD_PER_PASSENGER',
    penaltyValue: '50',
  },
  { daysBeforeMin: 30, daysBeforeMax: 59, penaltyType: 'PERCENT_OF_TOTAL', penaltyValue: '25' },
  { daysBeforeMin: 22, daysBeforeMax: 29, penaltyType: 'PERCENT_OF_TOTAL', penaltyValue: '40' },
  { daysBeforeMin: 15, daysBeforeMax: 21, penaltyType: 'PERCENT_OF_TOTAL', penaltyValue: '60' },
  { daysBeforeMin: 8, daysBeforeMax: 14, penaltyType: 'PERCENT_OF_TOTAL', penaltyValue: '80' },
  { daysBeforeMin: 0, daysBeforeMax: 7, penaltyType: 'PERCENT_OF_TOTAL', penaltyValue: '100' },
] as const;

/** Foto JPG de la galería (perfil `photo`). */
export const addPhoto = (media: InMemoryMedia) =>
  addMedia(media, { mimeType: 'image/jpeg', sizeBytes: 300_000 });

export class InMemoryCabinCategories implements CabinCategoryRepository {
  readonly rows = new Map<string, CabinCategoryRecord>();
  private seq = 0;

  listByShip(shipId: string) {
    return Promise.resolve(
      [...this.rows.values()]
        .filter((c) => c.shipId === shipId)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    );
  }
  activeCount(shipId: string) {
    return [...this.rows.values()].filter((c) => c.shipId === shipId && c.isActive).length;
  }
  findById(id: string) {
    return Promise.resolve(this.rows.get(id) ?? null);
  }
  nameTaken(shipId: string, name: string, excludeId?: string) {
    return Promise.resolve(
      [...this.rows.values()].some(
        (c) => c.shipId === shipId && c.id !== excludeId && sameText(c.name, name),
      ),
    );
  }
  async nextSortOrder(shipId: string) {
    const rows = await this.listByShip(shipId);
    return Math.max(-1, ...rows.map((c) => c.sortOrder)) + 1;
  }
  create(shipId: string, data: CabinCategoryData, sortOrder: number) {
    this.seq += 1;
    const row = {
      id: `cabin-${this.seq}`,
      shipId,
      sortOrder,
      isActive: true,
      updatedAt: new Date(),
      ...data,
    };
    this.rows.set(row.id, row);
    return Promise.resolve(row);
  }
  update(id: string, data: CabinCategoryData) {
    const row = { ...this.rows.get(id)!, ...data, updatedAt: new Date() };
    this.rows.set(id, row);
    return Promise.resolve(row);
  }
  setActive(id: string, isActive: boolean) {
    const row = { ...this.rows.get(id)!, isActive };
    this.rows.set(id, row);
    return Promise.resolve(row);
  }
  delete(id: string) {
    this.rows.delete(id);
    return Promise.resolve();
  }
  reorder(_shipId: string, ids: readonly string[]) {
    ids.forEach((id, index) => this.rows.set(id, { ...this.rows.get(id)!, sortOrder: index }));
    return Promise.resolve();
  }
}

type StoredShip = Omit<
  ShipRecord,
  'cruiseLineName' | 'cruiseLineActive' | 'spaceRatio' | 'activeCabinCategoryCount'
>;

/** Barcos en memoria. El ratio se calcula como MySQL; las categorías salen de `cabins`. */
export class InMemoryShips implements ShipRepository {
  readonly rows = new Map<string, StoredShip>();
  private seq = 0;

  constructor(
    private readonly lines: InMemoryCruiseLines,
    private readonly cabins: InMemoryCabinCategories,
  ) {}

  private record(id: string): ShipRecord {
    const row = this.rows.get(id)!;
    const line = this.lines.rows.get(row.cruiseLineId);
    return {
      ...row,
      images: row.images.map((image) => ({ ...image })),
      cruiseLineName: line?.name ?? '',
      cruiseLineActive: line?.isActive ?? false,
      spaceRatio: spaceRatio(row.tonnage, row.maxPassengers),
      activeCabinCategoryCount: this.cabins.activeCount(id),
    };
  }
  private all() {
    return [...this.rows.keys()].map((id) => this.record(id));
  }

  list(filter: ShipListFilter) {
    const items = this.all()
      .filter(
        (s) =>
          (filter.isActive === undefined || s.isActive === filter.isActive) &&
          (!filter.cruiseLineId || s.cruiseLineId === filter.cruiseLineId) &&
          (!filter.search || s.name.toLowerCase().includes(filter.search.toLowerCase())),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
    return Promise.resolve(page(items, filter));
  }
  idsByCruiseType(cruiseType: CruiseType) {
    return Promise.resolve(
      this.all()
        .filter((s) => s.cruiseType === cruiseType)
        .map((s) => s.id),
    );
  }

  idsByCruiseLine(cruiseLineId: string) {
    return Promise.resolve(
      this.all()
        .filter((s) => s.cruiseLineId === cruiseLineId)
        .map((s) => s.id),
    );
  }
  listSelectable(cruiseLineId?: string) {
    return Promise.resolve(
      this.all().filter(
        (s) =>
          s.isActive &&
          s.cruiseLineActive &&
          s.activeCabinCategoryCount > 0 &&
          (!cruiseLineId || s.cruiseLineId === cruiseLineId),
      ),
    );
  }
  findById(id: string) {
    return Promise.resolve(this.rows.has(id) ? this.record(id) : null);
  }
  nameTaken(cruiseLineId: string, name: string, excludeId?: string) {
    return Promise.resolve(
      [...this.rows.values()].some(
        (s) => s.cruiseLineId === cruiseLineId && s.id !== excludeId && sameText(s.name, name),
      ),
    );
  }
  create(data: ShipData) {
    this.seq += 1;
    const id = `ship-${this.seq}`;
    this.rows.set(id, { id, isActive: true, updatedAt: new Date(), ...data });
    return Promise.resolve(this.record(id));
  }
  update(id: string, data: ShipData) {
    this.rows.set(id, { ...this.rows.get(id)!, ...data, updatedAt: new Date() });
    return Promise.resolve(this.record(id));
  }
  setActive(id: string, isActive: boolean) {
    this.rows.set(id, { ...this.rows.get(id)!, isActive });
    return Promise.resolve(this.record(id));
  }
  delete(id: string) {
    this.rows.delete(id);
    for (const cabin of [...this.cabins.rows.values()]) {
      if (cabin.shipId === id) this.cabins.rows.delete(cabin.id);
    }
    return Promise.resolve();
  }
}

/** Barco de ejemplo de las fichas del cliente: 155.873 tn y 4.100 pasajeros → ratio 38. */
export const meravigliaInput = (cruiseLineId: string, photoIds: string[]): ShipData => ({
  cruiseLineId,
  name: 'MSC Meraviglia',
  description: 'Barco de la clase Meraviglia.\n\nNavega por el Caribe y las Bahamas.',
  videoUrl: null,
  yearBuilt: 2017,
  yearRenovated: null,
  cruiseType: 'MARITIME',
  tonnage: 155_873,
  maxPassengers: 4_100,
  totalCabins: null,
  crew: null,
  lengthFt: null,
  beamFt: null,
  flag: null,
  images: photoIds.map((mediaId, index) => ({ mediaId, isCover: index === 0 })),
});

export class InMemoryPorts implements PortRepository {
  readonly rows = new Map<string, PortRecord>();
  private seq = 0;

  list(filter: CatalogListFilter) {
    const items = [...this.rows.values()]
      .filter(
        (p) =>
          (filter.isActive === undefined || p.isActive === filter.isActive) &&
          (!filter.search ||
            normalizeForSearch(p.name).includes(normalizeForSearch(filter.search))),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
    return Promise.resolve(page(items, filter));
  }
  suggest(search: string | undefined, take: number) {
    return Promise.resolve(
      [...this.rows.values()]
        .filter(
          (p) =>
            p.isActive &&
            (!search || normalizeForSearch(p.name).includes(normalizeForSearch(search))),
        )
        .sort((a, b) => a.name.localeCompare(b.name))
        .slice(0, take),
    );
  }
  findById(id: string) {
    return Promise.resolve(this.rows.get(id) ?? null);
  }
  findByNameAndCountry(name: string, countryCode: string) {
    return Promise.resolve(
      [...this.rows.values()].find(
        (p) => p.countryCode === countryCode && sameText(p.name, name),
      ) ?? null,
    );
  }
  create(data: PortData) {
    this.seq += 1;
    const row = { id: `port-${this.seq}`, isActive: true, updatedAt: new Date(), ...data };
    this.rows.set(row.id, row);
    return Promise.resolve(row);
  }
  update(id: string, data: PortData) {
    const row = { ...this.rows.get(id)!, ...data, updatedAt: new Date() };
    this.rows.set(id, row);
    return Promise.resolve(row);
  }
  setActive(id: string, isActive: boolean) {
    const row = { ...this.rows.get(id)!, isActive };
    this.rows.set(id, row);
    return Promise.resolve(row);
  }
  delete(id: string) {
    this.rows.delete(id);
    return Promise.resolve();
  }
}

export class InMemoryInclusionItems implements InclusionItemRepository {
  readonly rows = new Map<string, InclusionItemRecord>();
  private seq = 0;

  list(filter: CatalogListFilter) {
    const items = [...this.rows.values()]
      .filter(
        (i) =>
          (filter.isActive === undefined || i.isActive === filter.isActive) &&
          (!filter.search ||
            normalizeForSearch(i.label).includes(normalizeForSearch(filter.search))),
      )
      .sort((a, b) => a.label.localeCompare(b.label));
    return Promise.resolve(page(items, filter));
  }
  listActive() {
    return Promise.resolve(
      [...this.rows.values()]
        .filter((i) => i.isActive)
        .sort((a, b) => a.label.localeCompare(b.label)),
    );
  }
  findById(id: string) {
    return Promise.resolve(this.rows.get(id) ?? null);
  }
  findManyByIds(ids: readonly string[]) {
    return Promise.resolve(ids.flatMap((id) => (this.rows.has(id) ? [this.rows.get(id)!] : [])));
  }
  findByLabel(label: string) {
    return Promise.resolve([...this.rows.values()].find((i) => sameText(i.label, label)) ?? null);
  }
  create(data: InclusionItemData) {
    this.seq += 1;
    const row = { id: `item-${this.seq}`, isActive: true, updatedAt: new Date(), ...data };
    this.rows.set(row.id, row);
    return Promise.resolve(row);
  }
  update(id: string, data: InclusionItemData) {
    const row = { ...this.rows.get(id)!, ...data, updatedAt: new Date() };
    this.rows.set(id, row);
    return Promise.resolve(row);
  }
  setActive(id: string, isActive: boolean) {
    const row = { ...this.rows.get(id)!, isActive };
    this.rows.set(id, row);
    return Promise.resolve(row);
  }
  delete(id: string) {
    this.rows.delete(id);
    return Promise.resolve();
  }
}

export class InMemoryCruiseLineInclusions implements CruiseLineInclusionRepository {
  readonly rows = new Map<string, CruiseLineInclusionData[]>();

  listByCruiseLine(cruiseLineId: string) {
    return Promise.resolve([...(this.rows.get(cruiseLineId) ?? [])]);
  }
  replace(cruiseLineId: string, items: readonly CruiseLineInclusionData[]) {
    this.rows.set(
      cruiseLineId,
      items.map((item) => ({ ...item })),
    );
    return Promise.resolve();
  }
}

/** D-44: la única plantilla general. */
export class InMemoryConditionTemplates implements ConditionTemplateRepository {
  template: ConditionTemplateRecord | null = null;
  private clock = 0;

  findGeneral(): Promise<ConditionTemplateRecord | null> {
    return Promise.resolve(this.template ? { ...this.template } : null);
  }

  saveGeneral(body: string): Promise<ConditionTemplateRecord> {
    this.clock += 1;
    this.template = {
      id: this.template?.id ?? 'plantilla-general',
      body,
      updatedAt: new Date(Date.UTC(2026, 11, 10, 0, 0, this.clock)),
    };
    return Promise.resolve({ ...this.template });
  }
}

/** HU-CRU-20 · Tarjetas de "Lo mejor del viaje" en memoria. */
export class InMemoryHighlightCards implements HighlightCardRepository {
  readonly rows = new Map<string, HighlightCardRecord>();
  /** Tarjetas que un paquete usa: borrarlas falla como la llave foránea RESTRICT. */
  inUse: (id: string) => boolean = () => false;
  private seq = 0;

  listLibrary(search: string | undefined, take: number) {
    return Promise.resolve(
      [...this.rows.values()]
        .filter((card) => card.isLibrary)
        .filter(
          (card) => !search || normalizeForSearch(card.title).includes(normalizeForSearch(search)),
        )
        .sort((a, b) => a.title.localeCompare(b.title))
        .slice(0, take),
    );
  }

  findById(id: string) {
    return Promise.resolve(this.rows.get(id) ?? null);
  }

  findManyByIds(ids: readonly string[]) {
    return Promise.resolve(ids.flatMap((id) => (this.rows.has(id) ? [this.rows.get(id)!] : [])));
  }

  create(data: HighlightCardData) {
    this.seq += 1;
    const card = { id: `card-${this.seq}`, ...data };
    this.rows.set(card.id, card);
    return Promise.resolve(card);
  }

  update(id: string, data: HighlightCardData) {
    const card = { id, ...data };
    this.rows.set(id, card);
    return Promise.resolve(card);
  }

  delete(id: string) {
    if (this.inUse(id)) return Promise.reject(new ReferencedEntryError());
    this.rows.delete(id);
    return Promise.resolve();
  }
}

/** Imagen cuadrada de 800 × 800 (perfil `square`). */
export const addSquare = (media: InMemoryMedia) =>
  addMedia(media, { mimeType: 'image/jpeg', sizeBytes: 300_000, width: 800, height: 800 });
