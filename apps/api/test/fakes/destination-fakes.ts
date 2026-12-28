import type { CatalogListFilter, CatalogPage } from '../../src/shared/catalog/catalog-list.js';
import type { UsageProvider } from '../../src/shared/usage/usage-registry.js';
import type { DestinationEntity } from '../../src/modules/destinations/domain/destination-usage.js';
import type {
  RegionData,
  RegionRecord,
  RegionRepository,
} from '../../src/modules/destinations/domain/region.js';
import type {
  SpecialEventData,
  SpecialEventRecord,
  SpecialEventRepository,
} from '../../src/modules/destinations/domain/special-event.js';

/** Compara como la intercalación de MySQL: sin mayúsculas ni tildes. */
export const sameText = (a: string, b: string) =>
  a.localeCompare(b, 'es', { sensitivity: 'base' }) === 0;
const containsText = (text: string, search: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .includes(
      search
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase(),
    );

const page = <T>(items: T[], { skip, take }: CatalogListFilter): CatalogPage<T> => ({
  items: items.slice(skip, skip + take),
  totalItems: items.length,
});

export class InMemoryRegions implements RegionRepository {
  readonly rows = new Map<string, RegionRecord>();
  private seq = 0;

  private sorted() {
    return [...this.rows.values()].sort(
      (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
    );
  }

  list(filter: CatalogListFilter) {
    const items = this.sorted().filter(
      (r) =>
        (filter.isActive === undefined || r.isActive === filter.isActive) &&
        (!filter.search || containsText(r.name, filter.search) || r.slug.includes(filter.search)),
    );
    return Promise.resolve(page(items, filter));
  }
  listActive() {
    return Promise.resolve(this.sorted().filter((r) => r.isActive));
  }
  listIds() {
    return Promise.resolve([...this.rows.keys()]);
  }
  findById(id: string) {
    return Promise.resolve(this.rows.get(id) ?? null);
  }
  findBySlug(slug: string) {
    return Promise.resolve([...this.rows.values()].find((r) => r.slug === slug) ?? null);
  }
  findConflict(data: RegionData, excludeId?: string) {
    const others = [...this.rows.values()].filter((r) => r.id !== excludeId);
    if (others.some((r) => sameText(r.name, data.name))) return Promise.resolve('name' as const);
    if (others.some((r) => r.slug === data.slug)) return Promise.resolve('slug' as const);
    return Promise.resolve(null);
  }
  nextSortOrder() {
    return Promise.resolve(Math.max(-1, ...[...this.rows.values()].map((r) => r.sortOrder)) + 1);
  }
  create(data: RegionData & { sortOrder: number }) {
    this.seq += 1;
    const row = { id: `region-${this.seq}`, isActive: true, updatedAt: new Date(), ...data };
    this.rows.set(row.id, row);
    return Promise.resolve(row);
  }
  update(id: string, data: RegionData) {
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
  reorder(ids: readonly string[]) {
    ids.forEach((id, sortOrder) => this.rows.set(id, { ...this.rows.get(id)!, sortOrder }));
    return Promise.resolve();
  }
}

export class InMemorySpecialEvents implements SpecialEventRepository {
  readonly rows = new Map<string, SpecialEventRecord>();
  private seq = 0;

  list(filter: CatalogListFilter) {
    const items = [...this.rows.values()].filter(
      (e) =>
        (filter.isActive === undefined || e.isActive === filter.isActive) &&
        (!filter.search || containsText(e.name, filter.search)),
    );
    return Promise.resolve(page(items, filter));
  }
  listSelectable(now: Date) {
    return Promise.resolve(
      [...this.rows.values()].filter(
        (e) => e.isActive && (e.endsAt === null || e.endsAt.getTime() > now.getTime()),
      ),
    );
  }
  findById(id: string) {
    return Promise.resolve(this.rows.get(id) ?? null);
  }
  slugTaken(slug: string, excludeId?: string) {
    return Promise.resolve(
      [...this.rows.values()].some((e) => e.slug === slug && e.id !== excludeId),
    );
  }
  create(data: SpecialEventData) {
    this.seq += 1;
    const row = { id: `event-${this.seq}`, isActive: true, updatedAt: new Date(), ...data };
    this.rows.set(row.id, row);
    return Promise.resolve(row);
  }
  update(id: string, data: SpecialEventData) {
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

/** Usos fijos por id, como si los informara `packages`. */
export class FakeUsages<TEntity extends string> implements UsageProvider<TEntity> {
  readonly counts = new Map<string, number>();
  set(entity: TEntity, id: string, count: number) {
    this.counts.set(`${entity}:${id}`, count);
  }
  countUsages(entity: TEntity, id: string) {
    return Promise.resolve(this.counts.get(`${entity}:${id}`) ?? 0);
  }
}

export type FakeDestinationUsages = FakeUsages<DestinationEntity>;
