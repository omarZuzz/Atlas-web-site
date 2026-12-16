import type {
  PackageToExpire,
  TrashedPackage,
  DuplicatePackageData,
  NewPackageData,
  PackageGeneralData,
  PackageListFilter,
  PackageListPage,
  PackageRecord,
  PackageScheduleData,
  PackageRepository,
} from '../../src/modules/packages/domain/package.js';
import {
  PACKAGE_EXPIRING_DAYS,
  normalizeForSearch,
  type PackageListTab,
  type PublicPackageSort,
} from '@atlas/shared';
import type {
  PublicPackageFilter,
  PublicPackageRepository,
  PublicPackageSummary,
} from '../../src/modules/packages/domain/public-package.js';
import type {
  FareData,
  PackageDeparturesData,
} from '../../src/modules/packages/domain/package-dates.js';
import {
  addUsd,
  computePricing,
  timesUsd,
} from '../../src/modules/packages/domain/package-pricing.js';
import type {
  PackageItineraryData,
  PackageRouteData,
  PackageTravelData,
} from '../../src/modules/packages/domain/package-travel.js';
import type {
  PackageHighlightsData,
  PackageInclusionsData,
  PackageTermsData,
} from '../../src/modules/packages/domain/package-content.js';
import type {
  PackageStatusRepository,
  PackageStatusSnapshot,
  PackageStatusTransition,
} from '../../src/modules/packages/domain/package-status.repository.js';

/**
 * Paquetes en memoria. Cada guardado avanza `updatedAt` 1 s para probar la concurrencia.
 * También es el repositorio de estados (mismas filas), como en Prisma.
 */
export class InMemoryPackages implements PackageRepository, PackageStatusRepository {
  readonly statusChanges: PackageStatusTransition[] = [];
  readonly rows = new Map<string, PackageRecord & { createdById: string; updatedById: string }>();
  readonly redirects = new Map<string, string>();
  /** Fecha de envío a la papelera (`trashed_at`), fuera de `PackageRecord`. */
  readonly trashedAt = new Map<string, Date>();
  private seq = 0;
  private clock = Date.UTC(2026, 11, 10, 12, 0, 0);

  private tick(): Date {
    this.clock += 1000;
    return new Date(this.clock);
  }

  /** Mismas reglas que el repositorio de Prisma (pestañas, filtros y contadores). */
  list(filter: PackageListFilter): Promise<PackageListPage> {
    const now = filter.now.getTime();
    const soon = now + PACKAGE_EXPIRING_DAYS * 86_400_000;
    const deadline = (row: PackageRecord) => row.saleDeadlineAt?.getTime() ?? null;
    const validity = (row: PackageRecord): boolean => {
      const at = deadline(row);
      switch (filter.validity) {
        case undefined:
          return true;
        case 'CURRENT':
          return row.status !== 'EXPIRED' && at !== null && at > now;
        case 'EXPIRING':
          return row.status !== 'EXPIRED' && at !== null && at > now && at <= soon;
        case 'EXPIRED':
          return row.status === 'EXPIRED' || (at !== null && at <= now);
      }
    };
    const matches = [...this.rows.values()].filter(
      (row) =>
        (!filter.search ||
          normalizeForSearch(row.title).includes(normalizeForSearch(filter.search))) &&
        (!filter.shipIds || filter.shipIds.includes(row.shipId)) &&
        (!filter.regionId || row.regionId === filter.regionId) &&
        (!filter.specialEventId || row.specialEventId === filter.specialEventId) &&
        validity(row) &&
        (!filter.createdFrom || row.createdAt >= filter.createdFrom) &&
        (!filter.createdTo || row.createdAt <= filter.createdTo),
    );
    const inTab: Record<PackageListTab, (row: PackageRecord) => boolean> = {
      ALL: (row) => row.status !== 'TRASHED',
      PUBLISHED: (row) => row.status === 'PUBLISHED',
      INACTIVE: (row) => row.status !== 'PUBLISHED' && row.status !== 'TRASHED',
      TRASHED: (row) => row.status === 'TRASHED',
    };
    const items = matches
      .filter(inTab[filter.tab])
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
    const start = (filter.page - 1) * filter.pageSize;
    return Promise.resolve({
      totalItems: items.length,
      counts: {
        ALL: matches.filter(inTab.ALL).length,
        PUBLISHED: matches.filter(inTab.PUBLISHED).length,
        INACTIVE: matches.filter(inTab.INACTIVE).length,
        TRASHED: matches.filter(inTab.TRASHED).length,
      },
      items: items.slice(start, start + filter.pageSize).map((row) => ({
        id: row.id,
        title: row.title,
        slug: row.slug,
        shipId: row.shipId,
        status: row.status,
        minPriceUsd: row.minPriceUsd,
        nextDepartureDate: row.nextDepartureDate ? new Date(row.nextDepartureDate) : null,
        saleDeadlineAt: row.saleDeadlineAt,
        createdById: row.createdById,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      })),
    });
  }

  findById(id: string): Promise<PackageRecord | null> {
    const row = this.rows.get(id);
    return Promise.resolve(row ? structuredClone(row) : null);
  }

  slugTaken(slug: string, excludeId?: string): Promise<boolean> {
    const used = [...this.rows.values()].some((row) => row.slug === slug && row.id !== excludeId);
    const owner = this.redirects.get(slug);
    return Promise.resolve(used || (owner !== undefined && owner !== excludeId));
  }

  create(data: NewPackageData): Promise<{ id: string }> {
    this.seq += 1;
    const id = `package-${this.seq}`;
    const now = this.tick();
    this.rows.set(id, {
      id,
      status: 'DRAFT',
      expiredReason: null,
      publishedAt: null,
      shipId: data.shipId,
      regionId: data.regionId,
      departurePortId: data.departurePortId,
      specialEventId: null,
      title: data.title,
      slug: data.slug,
      summary: '',
      description: '',
      durationDays: data.durationDays,
      durationNights: data.durationNights,
      coverMediaId: null,
      pdfMediaId: null,
      pdfUrl: null,
      saleDeadlineAt: null,
      publishFrom: null,
      badges: [],
      metaTitle: null,
      metaDescription: null,
      tipsIncluded: false,
      tipsPrepaidPerNightUsd: data.tipsPrepaidPerNightUsd,
      tipsOnboardPerNightUsd: data.tipsOnboardPerNightUsd,
      conditionsBody: data.conditionsBody,
      cancellationTiers: data.cancellationTiers.map((tier) => ({ ...tier })),
      inclusions: data.inclusions.map((row) => ({ ...row })),
      fareCount: 0,
      dateMode: 'SINGLE',
      faresByDeparture: false,
      minPriceUsd: null,
      nextDepartureDate: null,
      departures: [],
      fareVariants: [],
      fares: [],
      durationIsManual: false,
      itineraryDays: [],
      includesFlights: false,
      flights: [],
      hotelStays: [],
      transfers: [],
      routeMapMediaId: null,
      routeMapMobileMediaId: null,
      highlightCardIds: [],
      extras: [],
      createdAt: now,
      updatedAt: now,
      createdById: data.createdById,
      updatedById: data.createdById,
    });
    return Promise.resolve({ id });
  }

  /** Mismas reglas que Prisma: sin salidas vencidas ni sus tarifas y estadías; ids nuevos. */
  duplicate(sourceId: string, data: DuplicatePackageData): Promise<{ id: string }> {
    const source = this.rows.get(sourceId);
    if (!source) throw new Error(`No existe el paquete ${sourceId}`);
    this.seq += 1;
    const id = `package-${this.seq}`;
    const now = this.tick();
    const departureIds = new Map<string, string>();
    const departures = source.departures
      .filter((d) => d.status !== 'EXPIRED' && d.departureDate >= data.today)
      .map((departure, index) => {
        const newId = `${id}-departure-${index + 1}`;
        departureIds.set(departure.id, newId);
        return { ...departure, id: newId };
      });
    const variantIds = new Map(source.fareVariants.map((v, i) => [v.id, `${id}-variant-${i + 1}`]));
    const departureOf = (ref: string | null) => (ref === null ? null : departureIds.get(ref));
    const variantOf = (ref: string | null) => (ref === null ? null : (variantIds.get(ref) ?? null));
    const fares = source.fares.flatMap((fare, index) => {
      const departureId = departureOf(fare.departureId);
      if (departureId === undefined) return [];
      return [
        {
          ...fare,
          id: `${id}-fare-${index + 1}`,
          departureId,
          variantId: variantOf(fare.variantId),
        },
      ];
    });
    const hotelStays = source.hotelStays.flatMap((stay) => {
      const departureId = departureOf(stay.departureId);
      return departureId === undefined ? [] : [{ ...stay, departureId }];
    });
    this.rows.set(id, {
      ...structuredClone(source),
      id,
      status: 'DRAFT',
      expiredReason: null,
      publishedAt: null,
      title: data.title,
      slug: data.slug,
      saleDeadlineAt: null,
      publishFrom: null,
      departures,
      fareVariants: source.fareVariants.map((v) => ({ ...v, id: variantIds.get(v.id) ?? v.id })),
      fares,
      fareCount: fares.length,
      hotelStays,
      extras: source.extras.map((extra) => ({ ...extra, variantId: variantOf(extra.variantId) })),
      createdAt: now,
      updatedAt: now,
      createdById: data.createdById,
      updatedById: data.createdById,
    });
    this.applyPricing(id, data.today);
    return Promise.resolve({ id });
  }

  saveGeneral(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageGeneralData,
    updatedById: string,
    redirectFromSlug: string | null = null,
  ): Promise<boolean> {
    const row = this.rows.get(id);
    if (!row || row.updatedAt.getTime() !== expectedUpdatedAt.getTime()) {
      return Promise.resolve(false);
    }
    if (this.redirects.get(data.slug) === id) this.redirects.delete(data.slug);
    if (redirectFromSlug && redirectFromSlug !== data.slug)
      this.redirects.set(redirectFromSlug, id);
    this.rows.set(id, {
      ...row,
      ...data,
      badges: [...data.badges],
      updatedById,
      updatedAt: this.tick(),
    });
    return Promise.resolve(true);
  }

  saveDepartures(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageDeparturesData,
    updatedById: string,
    today: string,
  ): Promise<boolean> {
    const row = this.rows.get(id);
    if (!row || row.updatedAt.getTime() !== expectedUpdatedAt.getTime()) {
      return Promise.resolve(false);
    }
    const departures = data.departures.map((departure) => {
      if (departure.id) return { ...departure, id: departure.id };
      this.seq += 1;
      return { ...departure, id: `departure-${this.seq}` };
    });
    const kept = new Set(departures.map((departure) => departure.id));
    // ON DELETE CASCADE: las tarifas de las salidas quitadas se van con ellas.
    const fares = row.fares.filter(
      (fare) => fare.departureId === null || kept.has(fare.departureId),
    );
    this.rows.set(id, {
      ...row,
      dateMode: data.dateMode,
      faresByDeparture: data.faresByDeparture,
      departures: departures.sort((a, b) => a.departureDate.localeCompare(b.departureDate)),
      fares,
      fareCount: fares.length,
      updatedById,
      updatedAt: this.tick(),
    });
    this.applyPricing(id, today);
    return Promise.resolve(true);
  }

  saveFares(
    id: string,
    expectedUpdatedAt: Date,
    fares: FareData[],
    updatedById: string,
    today: string,
  ): Promise<boolean> {
    const row = this.rows.get(id);
    if (!row || row.updatedAt.getTime() !== expectedUpdatedAt.getTime()) {
      return Promise.resolve(false);
    }
    const variants = [...row.fareVariants];
    const variantId = (name: string | null): string | null => {
      if (name === null) return null;
      const found = variants.find((variant) => variant.name.toLowerCase() === name.toLowerCase());
      if (found) return found.id;
      this.seq += 1;
      variants.push({ id: `variant-${this.seq}`, name });
      return variants[variants.length - 1]!.id;
    };
    const saved = fares.map((fare) => {
      this.seq += 1;
      // Columnas generadas de MySQL: programa + impuestos, y eso × personas.
      const perPerson = addUsd(fare.programPriceUsd, fare.taxesUsd);
      return {
        id: `fare-${this.seq}`,
        departureId: fare.departureId,
        cabinCategoryId: fare.cabinCategoryId,
        variantId: variantId(fare.variantName),
        isGuaranteed: fare.isGuaranteed,
        occupancy: fare.occupancy,
        programPriceUsd: fare.programPriceUsd,
        taxesUsd: fare.taxesUsd,
        totalPerPersonUsd: perPerson,
        totalCabinUsd: timesUsd(perPerson, fare.occupancy),
        previousPriceUsd: fare.previousPriceUsd,
      };
    });
    const used = new Set(saved.map((fare) => fare.variantId));
    this.rows.set(id, {
      ...row,
      fares: saved,
      fareCount: saved.length,
      fareVariants: variants.filter((variant) => used.has(variant.id)),
      updatedById,
      updatedAt: this.tick(),
    });
    this.applyPricing(id, today);
    return Promise.resolve(true);
  }

  saveItinerary(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageItineraryData,
    updatedById: string,
  ): Promise<boolean> {
    return this.update(id, expectedUpdatedAt, updatedById, (row) => {
      row.itineraryDays = data.days.map((day) => ({ ...day }));
      if (data.duration) {
        row.durationDays = data.duration.days;
        row.durationNights = data.duration.nights;
      }
    });
  }

  saveTravel(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageTravelData,
    updatedById: string,
  ): Promise<boolean> {
    return this.update(id, expectedUpdatedAt, updatedById, (row) => {
      row.includesFlights = data.includesFlights;
      row.flights = data.flights.map((segment) => ({ ...segment }));
      row.hotelStays = data.hotelStays.map((stay) => ({ ...stay }));
      row.transfers = [...data.transfers];
    });
  }

  saveRoute(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageRouteData,
    updatedById: string,
  ): Promise<boolean> {
    return this.update(id, expectedUpdatedAt, updatedById, (row) => {
      row.routeMapMediaId = data.routeMapMediaId;
      row.routeMapMobileMediaId = data.routeMapMobileMediaId;
    });
  }

  saveInclusions(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageInclusionsData,
    updatedById: string,
  ): Promise<boolean> {
    return this.update(id, expectedUpdatedAt, updatedById, (row) => {
      row.inclusions = data.items.map((item) => ({ ...item }));
    });
  }

  saveHighlights(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageHighlightsData,
    updatedById: string,
  ): Promise<boolean> {
    return this.update(id, expectedUpdatedAt, updatedById, (row) => {
      row.highlightCardIds = [...data.cardIds];
    });
  }

  saveTerms(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageTermsData,
    updatedById: string,
  ): Promise<boolean> {
    return this.update(id, expectedUpdatedAt, updatedById, (row) => {
      row.conditionsBody = data.conditionsBody;
      row.cancellationTiers = data.cancellationTiers.map((tier) => ({ ...tier }));
      row.tipsIncluded = data.tipsIncluded;
      row.tipsPrepaidPerNightUsd = data.tipsPrepaidPerNightUsd;
      row.tipsOnboardPerNightUsd = data.tipsOnboardPerNightUsd;
      row.extras = data.extras.map((extra) => ({ ...extra }));
    });
  }

  saveSchedule(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageScheduleData,
    updatedById: string,
  ): Promise<boolean> {
    return this.update(id, expectedUpdatedAt, updatedById, (row) => {
      row.saleDeadlineAt = data.saleDeadlineAt;
      row.publishFrom = data.publishFrom;
    });
  }

  findForTransition(packageId: string): Promise<PackageStatusSnapshot | null> {
    const row = this.rows.get(packageId);
    return Promise.resolve(
      row
        ? { id: row.id, slug: row.slug, status: row.status, saleDeadlineAt: row.saleDeadlineAt }
        : null,
    );
  }

  applyTransition(transition: PackageStatusTransition): Promise<boolean> {
    const row = this.rows.get(transition.packageId);
    if (!row || row.status !== transition.from) return Promise.resolve(false);
    const { updatedById } = transition.fields;
    row.status = transition.to;
    row.expiredReason =
      transition.to === 'EXPIRED' ? (transition.fields.expiredReason ?? null) : null;
    if (transition.fields.publishedAt !== undefined)
      row.publishedAt = transition.fields.publishedAt;
    if (transition.fields.trashedAt) this.trashedAt.set(row.id, transition.fields.trashedAt);
    if (transition.fields.trashedAt === null) this.trashedAt.delete(row.id);
    if (updatedById) row.updatedById = updatedById;
    row.updatedAt = this.tick();
    this.statusChanges.push(transition);
    return Promise.resolve(true);
  }

  findTrashed(cutoff: Date | null): Promise<TrashedPackage[]> {
    const rows = [...this.rows.values()]
      .filter((row) => row.status === 'TRASHED')
      .map((row) => ({ row, at: this.trashedAt.get(row.id) ?? null }))
      .filter(({ at }) => cutoff === null || (at !== null && at <= cutoff))
      .sort((a, b) => (a.at?.getTime() ?? 0) - (b.at?.getTime() ?? 0));
    return Promise.resolve(
      rows.map(({ row, at }) => ({
        id: row.id,
        title: row.title,
        slug: row.slug,
        trashedAt: at,
        highlightCardIds: [...row.highlightCardIds],
      })),
    );
  }

  findDueForPublishing(now: Date): Promise<string[]> {
    return Promise.resolve(
      [...this.rows.values()]
        .filter(
          (row) =>
            row.status === 'DRAFT' &&
            row.publishFrom !== null &&
            row.publishFrom <= now &&
            (row.publishedAt === null || row.publishedAt < row.publishFrom),
        )
        .map((row) => row.id),
    );
  }

  expireDepartures(now: Date, today: string): Promise<string[]> {
    const touched: string[] = [];
    for (const row of this.rows.values()) {
      let changed = false;
      row.departures = row.departures.map((departure) => {
        const due =
          departure.status === 'ACTIVE' &&
          (departure.departureDate < today ||
            (departure.saleClosesAt !== null && departure.saleClosesAt <= now));
        if (!due) return departure;
        changed = true;
        return { ...departure, status: 'EXPIRED' };
      });
      if (changed) touched.push(row.id);
    }
    return Promise.resolve(touched);
  }

  findPublishedToExpire(now: Date, today: string): Promise<PackageToExpire[]> {
    const published = [...this.rows.values()].filter((row) => row.status === 'PUBLISHED');
    const onSale = (row: PackageRecord) =>
      row.departures.some(
        (d) =>
          d.status === 'ACTIVE' &&
          d.departureDate >= today &&
          (d.saleClosesAt === null || d.saleClosesAt > now),
      );
    return Promise.resolve([
      ...published
        .filter((row) => row.saleDeadlineAt !== null && row.saleDeadlineAt <= now)
        .map((row) => ({ id: row.id, reason: 'DEADLINE_REACHED' as const })),
      ...published
        .filter((row) => (row.saleDeadlineAt === null || row.saleDeadlineAt > now) && !onSale(row))
        .map((row) => ({ id: row.id, reason: 'NO_ACTIVE_DEPARTURES' as const })),
    ]);
  }

  deleteTrashed(id: string): Promise<boolean> {
    if (this.rows.get(id)?.status !== 'TRASHED') return Promise.resolve(false);
    this.rows.delete(id);
    this.trashedAt.delete(id);
    return Promise.resolve(true);
  }

  deleteDraft(id: string): Promise<boolean> {
    if (this.rows.get(id)?.status !== 'DRAFT') return Promise.resolve(false);
    this.rows.delete(id);
    return Promise.resolve(true);
  }

  /** Para el registro de uso de catálogos en las pruebas (HU-CRU-20). */
  highlightUsage(cardId: string): number {
    return [...this.rows.values()].filter((row) => row.highlightCardIds.includes(cardId)).length;
  }

  private update(
    id: string,
    expectedUpdatedAt: Date,
    updatedById: string,
    apply: (row: PackageRecord & { createdById: string; updatedById: string }) => void,
  ): Promise<boolean> {
    const row = this.rows.get(id);
    if (!row || row.updatedAt.getTime() !== expectedUpdatedAt.getTime()) {
      return Promise.resolve(false);
    }
    apply(row);
    row.updatedById = updatedById;
    row.updatedAt = this.tick();
    return Promise.resolve(true);
  }

  recalculatePricing(id: string, today: string): Promise<void> {
    this.applyPricing(id, today);
    return Promise.resolve();
  }

  private applyPricing(id: string, today: string): void {
    const row = this.rows.get(id);
    if (!row) return;
    const pricing = computePricing(row.departures, row.fares, today);
    row.departures = row.departures.map((departure) => ({
      ...departure,
      priceFromUsd: pricing.departurePrices.get(departure.id) ?? departure.priceFromUsd,
    }));
    row.minPriceUsd = pricing.minPriceUsd;
    row.nextDepartureDate = pricing.nextDepartureDate;
  }
}

/**
 * Sitio público (D-77) sobre las mismas filas que `InMemoryPackages`, con las reglas del
 * repositorio de Prisma: visibles, filtros, orden y paginación.
 */
export class InMemoryPublicPackages implements PublicPackageRepository {
  constructor(private readonly packages: InMemoryPackages) {}

  private onSale(row: PackageRecord, now: Date, today: string): string[] {
    return row.departures
      .filter(
        (departure) =>
          departure.status === 'ACTIVE' &&
          departure.departureDate >= today &&
          (departure.saleClosesAt === null || departure.saleClosesAt > now),
      )
      .map((departure) => departure.departureDate)
      .sort();
  }

  private summary(row: PackageRecord, now: Date, today: string): PublicPackageSummary {
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      summary: row.summary,
      durationDays: row.durationDays,
      durationNights: row.durationNights,
      shipId: row.shipId,
      regionId: row.regionId,
      departurePortId: row.departurePortId,
      coverMediaId: row.coverMediaId,
      badges: [...row.badges],
      minPriceUsd: row.minPriceUsd,
      nextDepartureDate: row.nextDepartureDate,
      departureDates: this.onSale(row, now, today),
      itineraryPortIds: row.itineraryDays.flatMap((day) => (day.portId ? [day.portId] : [])),
    };
  }

  private visible(now: Date, today: string): PackageRecord[] {
    return [...this.packages.rows.values()].filter(
      (row) =>
        row.status === 'PUBLISHED' &&
        row.saleDeadlineAt !== null &&
        row.saleDeadlineAt > now &&
        this.onSale(row, now, today).length > 0,
    );
  }

  private sort(rows: PackageRecord[], sort: PublicPackageSort): PackageRecord[] {
    const text = (value: string | null) => value ?? '9999';
    const cents = (value: string | null) =>
      value === null ? Number.MAX_SAFE_INTEGER : Math.round(Number(value) * 100);
    return [...rows].sort((a, b) => {
      if (sort === 'price-asc') {
        return cents(a.minPriceUsd) - cents(b.minPriceUsd) || a.id.localeCompare(b.id);
      }
      if (sort === 'recent') {
        return (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0);
      }
      return (
        text(a.nextDepartureDate).localeCompare(text(b.nextDepartureDate)) ||
        a.id.localeCompare(b.id)
      );
    });
  }

  listVisible(filter: PublicPackageFilter) {
    const { now, today, departureRange } = filter;
    const rows = this.sort(
      this.visible(now, today).filter(
        (row) =>
          (!filter.regionId || row.regionId === filter.regionId) &&
          (!filter.shipIds || filter.shipIds.includes(row.shipId)) &&
          (!departureRange ||
            this.onSale(row, now, today).some(
              (date) => date >= departureRange.from && date < departureRange.to,
            )),
      ),
      filter.sort,
    );
    const start = (filter.page - 1) * filter.pageSize;
    return Promise.resolve({
      items: rows.slice(start, start + filter.pageSize).map((row) => this.summary(row, now, today)),
      totalItems: rows.length,
    });
  }

  findAllVisible(now: Date, today: string) {
    return Promise.resolve(
      this.sort(this.visible(now, today), 'next-departure').map((row) =>
        this.summary(row, now, today),
      ),
    );
  }

  findIdBySlug(slug: string) {
    return Promise.resolve(
      [...this.packages.rows.values()].find((row) => row.slug === slug)?.id ?? null,
    );
  }

  findCurrentSlug(oldSlug: string) {
    const id = this.packages.redirects.get(oldSlug);
    return Promise.resolve((id && this.packages.rows.get(id)?.slug) ?? null);
  }
}
