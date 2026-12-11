import type {
  NewPackageData,
  PackageGeneralData,
  PackageListFilter,
  PackageRecord,
  PackageRepository,
} from '../../src/modules/packages/domain/package.js';
import { normalizeForSearch } from '@atlas/shared';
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

/** Paquetes en memoria. Cada guardado avanza `updatedAt` 1 s para probar la concurrencia. */
export class InMemoryPackages implements PackageRepository {
  readonly rows = new Map<string, PackageRecord & { createdById: string; updatedById: string }>();
  readonly redirects = new Map<string, string>();
  private seq = 0;
  private clock = Date.UTC(2026, 11, 10, 12, 0, 0);

  private tick(): Date {
    this.clock += 1000;
    return new Date(this.clock);
  }

  list(filter: PackageListFilter) {
    const items = [...this.rows.values()]
      .filter((row) => row.status !== 'TRASHED')
      .filter(
        (row) =>
          !filter.search ||
          normalizeForSearch(row.title).includes(normalizeForSearch(filter.search)),
      )
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
    const start = (filter.page - 1) * filter.pageSize;
    return Promise.resolve({
      totalItems: items.length,
      items: items.slice(start, start + filter.pageSize).map((row) => ({
        id: row.id,
        title: row.title,
        slug: row.slug,
        shipId: row.shipId,
        status: row.status,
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

  saveGeneral(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageGeneralData,
    updatedById: string,
  ): Promise<boolean> {
    const row = this.rows.get(id);
    if (!row || row.updatedAt.getTime() !== expectedUpdatedAt.getTime()) {
      return Promise.resolve(false);
    }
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
