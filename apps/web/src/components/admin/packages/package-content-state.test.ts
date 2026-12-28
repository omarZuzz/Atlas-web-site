import { describe, expect, it } from 'vitest';
import type { HighlightCard, PackageDetail } from '@atlas/shared';
import { detail } from './package-detail.fixture';
import {
  conditionsModified,
  emptyExtra,
  hasTermsErrors,
  highlightsNotice,
  inclusionColumn,
  markInclusion,
  mergeCruiseLineInclusions,
  toInclusionsRequest,
  toTermsDraft,
  toTermsRequest,
  toTierRows,
  validateTerms,
} from './package-content-state';

const wifi = { id: 'item-wifi', label: 'Wifi' };
const drinks = { id: 'item-drinks', label: 'Bebidas' };

const card = (n: number): HighlightCard => ({
  id: `card-${n}`,
  title: `Tarjeta ${n}`,
  description: null,
  isLibrary: false,
  image: null,
  usageCount: 1,
});

/** Los mismos 6 tramos de MSC que usan las pruebas de la API (MSC_TIERS). */
const mscTiers = toTierRows([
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
]);

describe('Incluye / No incluye (HU-CRU-19)', () => {
  it('marcar un ítem en una columna lo saca de la otra', () => {
    const included = markInclusion([], wifi, 'INCLUDED');
    const moved = markInclusion(included, wifi, 'EXCLUDED');
    expect(inclusionColumn(moved, 'INCLUDED')).toEqual([]);
    expect(inclusionColumn(moved, 'EXCLUDED').map((row) => row.itemId)).toEqual(['item-wifi']);
  });

  it('desmarcar quita el ítem; no hay mínimo ni máximo', () => {
    const rows = markInclusion(markInclusion([], wifi, 'INCLUDED'), wifi, null);
    expect(rows).toEqual([]);
    expect(toInclusionsRequest(rows, 'v1').items).toEqual([]);
  });

  it('cargar los ítems de la naviera no cambia los ya marcados', () => {
    const rows = markInclusion([], wifi, 'EXCLUDED');
    const merged = mergeCruiseLineInclusions(rows, [
      { itemId: 'item-wifi', label: 'Wifi', kind: 'INCLUDED', detail: null },
      { itemId: 'item-drinks', label: drinks.label, kind: 'INCLUDED', detail: 'Paquete básico' },
    ]);
    expect(merged.added).toBe(1);
    expect(inclusionColumn(merged.rows, 'EXCLUDED').map((row) => row.itemId)).toEqual([
      'item-wifi',
    ]);
    expect(toInclusionsRequest(merged.rows, 'v1').items).toEqual([
      { inclusionItemId: 'item-drinks', kind: 'INCLUDED', detail: 'Paquete básico' },
      { inclusionItemId: 'item-wifi', kind: 'EXCLUDED', detail: null },
    ]);
  });
});

describe('Lo mejor del viaje (HU-CRU-20)', () => {
  it('avisa con 1 o 2 tarjetas y rechaza más de 10', () => {
    expect(highlightsNotice([])).toBeNull();
    expect(highlightsNotice([card(1), card(2)])).toBe('noCarousel');
    expect(highlightsNotice([1, 2, 3].map(card))).toBeNull();
    expect(highlightsNotice(Array.from({ length: 11 }, (_, i) => card(i)))).toBe('tooMany');
  });
});

describe('Condiciones, cancelación y adicionales (HU-CRU-21 a HU-CRU-23)', () => {
  const base: PackageDetail = { ...detail, conditionTemplateBody: 'Plantilla general.' };

  it('los 6 tramos de MSC son válidos y se envían como números', () => {
    const draft = { ...toTermsDraft(base), tiers: mscTiers };
    expect(hasTermsErrors(validateTerms(draft))).toBe(false);
    const request = toTermsRequest(draft, 'v1');
    expect(request.cancellationTiers).toHaveLength(6);
    expect(request.cancellationTiers[0]).toEqual({
      daysBeforeMin: 60,
      daysBeforeMax: null,
      penaltyType: 'FIXED_USD_PER_PASSENGER',
      penaltyValue: '50',
    });
  });

  it('un hueco entre tramos se rechaza', () => {
    const withGap = mscTiers.filter((row) => row.daysBeforeMin !== '22');
    const errors = validateTerms({ ...toTermsDraft(base), tiers: withGap });
    expect(errors.tiers.length).toBeGreaterThan(0);
  });

  it('sin tramos se puede guardar el borrador', () => {
    expect(hasTermsErrors(validateTerms(toTermsDraft(base)))).toBe(false);
  });

  it('restaurar la plantilla deja el texto igual a la plantilla', () => {
    const edited = { ...toTermsDraft(base), conditionsBody: 'Texto propio.' };
    expect(conditionsModified(edited, base.conditionTemplateBody)).toBe(true);
    const restored = { ...edited, conditionsBody: 'Plantilla general.' };
    expect(conditionsModified(restored, base.conditionTemplateBody)).toBe(false);
    expect(conditionsModified(edited, null)).toBe(false);
  });

  it('un adicional necesita nombre y un precio válido en USD', () => {
    const extra = { ...emptyExtra(), priceUsd: '-5' };
    const errors = validateTerms({ ...toTermsDraft(base), extras: [extra] });
    expect(errors.extras[extra.key]).toEqual(['name', 'price']);
  });

  it('con propinas incluidas no se validan los montos', () => {
    const draft = { ...toTermsDraft(base), tipsIncluded: true, tipsPrepaid: 'abc' };
    expect(validateTerms(draft).tips).toBe(false);
  });
});
