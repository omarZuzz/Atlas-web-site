import type { CancellationTierInput, InclusionKind } from '@atlas/shared';
import type {
  PackageContentRecord,
  PackageHighlightsData,
  PackageInclusionsData,
  PackageTermsData,
} from './package-content.js';
import type { FareData, PackageDatesRecord, PackageDeparturesData } from './package-dates.js';
import type { PackageStatus } from './package-status.js';
import type {
  PackageItineraryData,
  PackageRouteData,
  PackageTravelData,
  PackageTravelRecord,
} from './package-travel.js';

/** Ítem "Incluye / No incluye" del paquete (`package_inclusions`). */
export interface PackageInclusionData {
  inclusionItemId: string;
  kind: InclusionKind;
  detail: string | null;
}

/** Paquete con lo que usa el formulario. Montos en USD como texto decimal. */
export interface PackageRecord
  extends PackageDatesRecord, PackageTravelRecord, PackageContentRecord {
  id: string;
  status: PackageStatus;
  shipId: string;
  regionId: string;
  departurePortId: string;
  specialEventId: string | null;
  title: string;
  slug: string;
  summary: string;
  description: string;
  durationDays: number;
  durationNights: number;
  coverMediaId: string | null;
  pdfMediaId: string | null;
  pdfUrl: string | null;
  /** En su orden. */
  badges: string[];
  metaTitle: string | null;
  metaDescription: string | null;
  tipsIncluded: boolean;
  tipsPrepaidPerNightUsd: string | null;
  tipsOnboardPerNightUsd: string | null;
  conditionsBody: string | null;
  cancellationTiers: CancellationTierInput[];
  inclusions: PackageInclusionData[];
  /** Tarifas cargadas: con tarifas no se cambia el barco (sus categorías son del barco). */
  fareCount: number;
  createdAt: Date;
  updatedAt: Date;
}

/** Borrador nuevo con lo que se copia de los catálogos (HU-CRU-10 · criterios 1 y 3). */
export interface NewPackageData {
  shipId: string;
  regionId: string;
  departurePortId: string;
  title: string;
  slug: string;
  durationDays: number;
  durationNights: number;
  tipsPrepaidPerNightUsd: string | null;
  tipsOnboardPerNightUsd: string | null;
  conditionTemplateId: string | null;
  conditionsBody: string | null;
  cancellationPolicyId: string | null;
  cancellationTiers: CancellationTierInput[];
  inclusions: PackageInclusionData[];
  createdById: string;
}

/** Paso 1 del formulario. */
export interface PackageGeneralData {
  shipId: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  regionId: string;
  departurePortId: string;
  specialEventId: string | null;
  durationDays: number;
  durationNights: number;
  durationIsManual: boolean;
  coverMediaId: string | null;
  pdfMediaId: string | null;
  pdfUrl: string | null;
  badges: string[];
  metaTitle: string | null;
  metaDescription: string | null;
}

export interface PackageListRow {
  id: string;
  title: string;
  slug: string;
  shipId: string;
  status: PackageStatus;
  updatedAt: Date;
}

export interface PackageListFilter {
  page: number;
  pageSize: number;
  search?: string;
}

export interface PackageRepository {
  /** Sin los de la papelera, de lo más reciente a lo más antiguo. */
  list(filter: PackageListFilter): Promise<{ items: PackageListRow[]; totalItems: number }>;
  findById(id: string): Promise<PackageRecord | null>;
  /** Usado por otro paquete o por una redirección de slug antigua. */
  slugTaken(slug: string, excludeId?: string): Promise<boolean>;
  create(data: NewPackageData): Promise<{ id: string }>;
  /**
   * Guarda el paso 1 y reemplaza las etiquetas en una transacción, solo si `updatedAt` sigue
   * igual. `false` = otro guardó antes (409, RNF-CRU-15).
   */
  saveGeneral(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageGeneralData,
    updatedById: string,
  ): Promise<boolean>;
  /**
   * HU-CRU-11 y HU-CRU-12: guarda la modalidad y reemplaza las salidas (las que faltan se borran con
   * sus tarifas, vuelos y hoteles) y recalcula los precios, todo en una transacción.
   */
  saveDepartures(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageDeparturesData,
    updatedById: string,
    today: string,
  ): Promise<boolean>;
  /** HU-CRU-13: reemplaza las tarifas (crea las variantes nuevas) y recalcula los precios. */
  saveFares(
    id: string,
    expectedUpdatedAt: Date,
    fares: FareData[],
    updatedById: string,
    today: string,
  ): Promise<boolean>;
  /** `packagePricing.recalculate`: lo usarán también las tareas programadas. */
  recalculatePricing(id: string, today: string): Promise<void>;
  /**
   * HU-CRU-15: reemplaza los días (borra y vuelve a insertar: la llave única (paquete, día) impide
   * renumerar fila por fila) y, si viene, guarda la duración. Una transacción.
   */
  saveItinerary(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageItineraryData,
    updatedById: string,
  ): Promise<boolean>;
  /** HU-CRU-16 y HU-CRU-17: vuelo, hoteles y traslados, en una transacción. */
  saveTravel(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageTravelData,
    updatedById: string,
  ): Promise<boolean>;
  /** HU-CRU-18: mapas de la ruta. */
  saveRoute(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageRouteData,
    updatedById: string,
  ): Promise<boolean>;
  /** HU-CRU-19: ítems "Incluye / No incluye", en una transacción. */
  saveInclusions(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageInclusionsData,
    updatedById: string,
  ): Promise<boolean>;
  /** HU-CRU-20: tarjetas de "Lo mejor del viaje", en una transacción. */
  saveHighlights(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageHighlightsData,
    updatedById: string,
  ): Promise<boolean>;
  /** HU-CRU-21 a HU-CRU-23: condiciones, tramos, propinas y adicionales, en una transacción. */
  saveTerms(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageTermsData,
    updatedById: string,
  ): Promise<boolean>;
}

export const PACKAGE_REPOSITORY = Symbol('PACKAGE_REPOSITORY');
