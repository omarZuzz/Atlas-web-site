import { describe, expect, it } from 'vitest';
import type { CruiseLineInclusion, InclusionItem } from '@atlas/shared';
import {
  emptyInclusionRow,
  inclusionOptions,
  kindFor,
  toInclusionRows,
  toInclusionRowsRequest,
  validateInclusionRows,
} from './cruise-line-inclusions-state';
import {
  toInclusionItemDraft,
  toInclusionItemRequest,
  validateInclusionItem,
} from './inclusion-item-form-state';

const item = (id: string, label: string, extra: Partial<InclusionItem> = {}): InclusionItem => ({
  id,
  label,
  icon: null,
  suggestedType: 'BOTH',
  isActive: true,
  updatedAt: '2026-12-10T00:00:00.000Z',
  ...extra,
});

describe('formulario del ítem (HU-CRU-07)', () => {
  it('exige el texto y lo envía sin espacios repetidos; sin ícono va null', () => {
    const draft = toInclusionItemDraft();
    expect(validateInclusionItem(draft)).toEqual({ label: 'required' });
    const filled = { ...draft, label: '  Tasas   portuarias ' };
    expect(validateInclusionItem(filled)).toEqual({});
    expect(toInclusionItemRequest(filled)).toEqual({
      label: 'Tasas portuarias',
      icon: null,
      suggestedType: 'BOTH',
    });
  });
});

describe('ítems habituales de la naviera (D-35)', () => {
  const tasas = item('i1', 'Tasas portuarias', { suggestedType: 'INCLUDED' });
  const propinas = item('i2', 'Propinas', { isActive: false });
  const current: CruiseLineInclusion[] = [{ item: propinas, kind: 'EXCLUDED', detail: 'USD 16' }];

  it('valida filas sin ítem y repetidos, y arma el pedido en orden', () => {
    const rows = toInclusionRows(current);
    expect(validateInclusionRows([...rows, emptyInclusionRow()])).toBe('pick');
    expect(validateInclusionRows([...rows, ...toInclusionRows(current)])).toBe('duplicated');
    expect(toInclusionRowsRequest(rows)).toEqual({
      items: [{ inclusionItemId: 'i2', kind: 'EXCLUDED', detail: 'USD 16' }],
    });
  });

  it('el tipo toma el sugerido; "Ambos" deja el que estaba', () => {
    expect(kindFor(tasas, 'EXCLUDED')).toBe('INCLUDED');
    expect(kindFor(item('i3', 'Wifi'), 'EXCLUDED')).toBe('EXCLUDED');
  });

  it('las opciones suman los inactivos que la naviera ya tiene', () => {
    expect(inclusionOptions([tasas], current).map((o) => o.id)).toEqual(['i2', 'i1']);
  });
});
