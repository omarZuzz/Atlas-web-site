import type { DepartureStatus, PackageDateMode } from '@atlas/shared';

/** Salida del paquete (`package_departures`). Fechas `AAAA-MM-DD`; montos USD como texto. */
export interface DepartureRecord {
  id: string;
  departureDate: string;
  returnDate: string;
  priceFromUsd: string | null;
  taxesUsd: string | null;
  capacity: number | null;
  status: DepartureStatus;
  saleClosesAt: Date | null;
}

export interface FareVariantRecord {
  id: string;
  name: string;
}

/** Tarifa por cabina (`package_fares`). Los totales los calcula MySQL: solo lectura. */
export interface FareRecord {
  id: string;
  departureId: string | null;
  cabinCategoryId: string;
  variantId: string | null;
  isGuaranteed: boolean;
  occupancy: number;
  programPriceUsd: string;
  taxesUsd: string;
  totalPerPersonUsd: string | null;
  totalCabinUsd: string | null;
  previousPriceUsd: string | null;
}

/** Lo que el paso 2 lee del paquete. */
export interface PackageDatesRecord {
  dateMode: PackageDateMode;
  faresByDeparture: boolean;
  minPriceUsd: string | null;
  nextDepartureDate: string | null;
  /** Por fecha de zarpe. */
  departures: DepartureRecord[];
  fareVariants: FareVariantRecord[];
  /** En su orden. */
  fares: FareRecord[];
}

/** Salida a guardar: `id` `null` = nueva. Las que no vienen se eliminan con sus tarifas. */
export interface DepartureData {
  id: string | null;
  departureDate: string;
  returnDate: string;
  priceFromUsd: string | null;
  taxesUsd: string | null;
  capacity: number | null;
  status: DepartureStatus;
  saleClosesAt: Date | null;
}

export interface PackageDeparturesData {
  dateMode: PackageDateMode;
  faresByDeparture: boolean;
  departures: DepartureData[];
}

/** Tarifa a guardar; la variante se crea por su nombre si no existe. */
export interface FareData {
  cabinCategoryId: string;
  variantName: string | null;
  departureId: string | null;
  isGuaranteed: boolean;
  occupancy: number;
  programPriceUsd: string;
  taxesUsd: string;
  previousPriceUsd: string | null;
}
