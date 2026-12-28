import type {
  CancellationTierInput,
  InclusionKind,
  PackageListTab,
  PackageValidityFilter,
} from '@atlas/shared';
import type {
  PackageContentRecord,
  PackageHighlightsData,
  PackageInclusionsData,
  PackageTermsData,
} from './package-content.js';
import type { FareData, PackageDatesRecord, PackageDeparturesData } from './package-dates.js';
import type { PackageExpiredReason, PackageStatus } from './package-status.js';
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
  /** HU-CRU-31: motivo del vencimiento; null si no está vencido. */
  expiredReason: PackageExpiredReason | null;
  /** Última publicación (para no republicar solo un paquete despublicado a mano). */
  publishedAt: Date | null;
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
  /** HU-CRU-30 (paso 8): fecha límite de venta y publicación programada, en UTC. */
  saleDeadlineAt: Date | null;
  publishFrom: Date | null;
  createdById: string | null;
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
  minPriceUsd: string | null;
  nextDepartureDate: Date | null;
  saleDeadlineAt: Date | null;
  createdById: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/** HU-CRU-24 · criterio 2. Todo ya resuelto: la naviera llega como sus barcos. */
export interface PackageListFilter {
  page: number;
  pageSize: number;
  tab: PackageListTab;
  search?: string;
  /** `[]` = ningún barco coincide (lista vacía). */
  shipIds?: string[];
  regionId?: string;
  specialEventId?: string;
  validity?: PackageValidityFilter;
  createdFrom?: Date;
  createdTo?: Date;
  /** Para la vigencia y la alerta de 7 días. */
  now: Date;
}

/** Paso 8 · instantes UTC (el panel los escribe en hora de Santiago). */
export interface PackageScheduleData {
  saleDeadlineAt: Date | null;
  publishFrom: Date | null;
}

export interface PackageListPage {
  items: PackageListRow[];
  totalItems: number;
  counts: Record<PackageListTab, number>;
}

/** HU-CRU-26 · Datos de la copia: lo demás se toma del paquete de origen. */
export interface DuplicatePackageData {
  title: string;
  slug: string;
  createdById: string;
  /** Fecha de negocio (`AAAA-MM-DD`): las salidas anteriores no se copian. */
  today: string;
}

/** HU-CRU-28 y HU-CRU-35 · Un paquete de la papelera que se puede borrar definitivamente. */
export interface TrashedPackage {
  id: string;
  title: string;
  slug: string;
  trashedAt: Date | null;
  highlightCardIds: string[];
}

/** HU-CRU-31 · Un Publicado que debe vencer, con su motivo. */
export interface PackageToExpire {
  id: string;
  reason: PackageExpiredReason;
}

export interface PackageRepository {
  /** De lo más reciente a lo más antiguo, con el contador de cada pestaña. */
  list(filter: PackageListFilter): Promise<PackageListPage>;
  findById(id: string): Promise<PackageRecord | null>;
  /** Usado por otro paquete o por una redirección de slug antigua. */
  slugTaken(slug: string, excludeId?: string): Promise<boolean>;
  create(data: NewPackageData): Promise<{ id: string }>;
  /**
   * HU-CRU-26 · Copia el paquete y sus hijos en una transacción, como Inactivo (`DRAFT`), sin
   * salidas vencidas, fecha límite ni fecha de publicación. Reutiliza los archivos y tarjetas.
   */
  duplicate(sourceId: string, data: DuplicatePackageData): Promise<{ id: string }>;
  /** Paquetes en la papelera desde antes de `cutoff` (`null` = todos), del más antiguo al más nuevo. */
  findTrashed(cutoff: Date | null): Promise<TrashedPackage[]>;
  /**
   * HU-CRU-30 · criterio 3: Inactivos (no vencidos) cuyo "Publicar desde" llegó y que no se
   * publicaron desde entonces (un despublicado a mano no se vuelve a publicar solo).
   */
  findDueForPublishing(now: Date): Promise<string[]>;
  /**
   * HU-CRU-31 · criterio 2: marca como vencidas las salidas activas que ya zarparon (`today`, día de
   * Santiago) o cuya venta cerró. Devuelve los paquetes afectados, sin repetir.
   */
  expireDepartures(now: Date, today: string): Promise<string[]>;
  /** HU-CRU-31 · criterios 1 y 3: Publicados con la fecha límite cumplida o sin salidas a la venta. */
  findPublishedToExpire(now: Date, today: string): Promise<PackageToExpire[]>;
  /**
   * Borra el paquete y sus hijos (cascada de la base), solo si sigue en la papelera. No toca los
   * archivos ni los catálogos. `false` = ya no estaba en la papelera.
   */
  deleteTrashed(id: string): Promise<boolean>;
  /**
   * HU-CRU-54: descarta un borrador (`DRAFT`) que la importación no pudo terminar, con sus hijos
   * (cascada de la base). `false` = ya no era un borrador.
   */
  deleteDraft(id: string): Promise<boolean>;
  /**
   * Guarda el paso 1 y reemplaza las etiquetas en una transacción, solo si `updatedAt` sigue
   * igual. `false` = otro guardó antes (409, RNF-CRU-15).
   */
  saveGeneral(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageGeneralData,
    updatedById: string,
    /** HU-CRU-25 · criterio 6: slug anterior de un publicado, para su redirección 301. */
    redirectFromSlug?: string | null,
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
  /** HU-CRU-30 (paso 8): fecha límite de venta y publicación programada. */
  saveSchedule(
    id: string,
    expectedUpdatedAt: Date,
    data: PackageScheduleData,
    updatedById: string,
  ): Promise<boolean>;
}

export const PACKAGE_REPOSITORY = Symbol('PACKAGE_REPOSITORY');
