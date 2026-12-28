/** HU-CRU-07 · Ítems "Incluye / No incluye". */
export const INCLUSION_LABEL_MAX = 150;
export const INCLUSION_DETAIL_MAX = 500;

export const INCLUSION_SUGGESTED_TYPES = ['INCLUDED', 'EXCLUDED', 'BOTH'] as const;
export type InclusionSuggestedType = (typeof INCLUSION_SUGGESTED_TYPES)[number];

export const INCLUSION_KINDS = ['INCLUDED', 'EXCLUDED'] as const;
export type InclusionKind = (typeof INCLUSION_KINDS)[number];

/**
 * Íconos permitidos (Font Awesome Free, estilo sólido, D-41). La API solo acepta estos nombres;
 * la web los dibuja con `@fortawesome/free-solid-svg-icons`.
 */
export const INCLUSION_ICONS = [
  'ship',
  'bed',
  'plane',
  'bus',
  'suitcase-rolling',
  'utensils',
  'mug-hot',
  'martini-glass',
  'wifi',
  'umbrella-beach',
  'water',
  'person-hiking',
  'camera',
  'spa',
  'child',
  'ticket',
  'passport',
  'shield-halved',
  'hand-holding-dollar',
  'receipt',
  'check',
  'xmark',
] as const;
export type InclusionIcon = (typeof INCLUSION_ICONS)[number];
