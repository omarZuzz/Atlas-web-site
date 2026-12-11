import type { CancellationTierInput } from '@atlas/shared';
import type { PackageInclusionData } from './package.js';

/** HU-CRU-23 · Adicional (`package_extras`). Precio en USD como texto decimal. */
export interface PackageExtraRecord {
  name: string;
  description: string | null;
  priceUsd: string | null;
  variantId: string | null;
}

/** Lo que agregan los pasos 5 a 7 al paquete. */
export interface PackageContentRecord {
  /** HU-CRU-20: tarjetas de "Lo mejor del viaje", en su orden. */
  highlightCardIds: string[];
  extras: PackageExtraRecord[];
}

/** HU-CRU-19: reemplaza los ítems; cada columna en su orden. */
export interface PackageInclusionsData {
  items: PackageInclusionData[];
}

/** HU-CRU-20: reemplaza las tarjetas del paquete. */
export interface PackageHighlightsData {
  cardIds: string[];
}

/** HU-CRU-21 a HU-CRU-23: condiciones, cancelación, propinas y adicionales, juntos. */
export interface PackageTermsData {
  conditionsBody: string | null;
  cancellationTiers: CancellationTierInput[];
  tipsIncluded: boolean;
  tipsPrepaidPerNightUsd: string | null;
  tipsOnboardPerNightUsd: string | null;
  extras: PackageExtraRecord[];
}
