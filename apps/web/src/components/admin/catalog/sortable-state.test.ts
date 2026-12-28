import { describe, expect, it } from 'vitest';
import { moveItem, sameOrder } from './sortable-state';

describe('orden por arrastre', () => {
  it('mueve hacia arriba y hacia abajo', () => {
    expect(moveItem(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
    expect(moveItem(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
  });

  it('ignora posiciones fuera de la lista', () => {
    expect(moveItem(['a', 'b'], 0, 5)).toEqual(['a', 'b']);
  });

  it('compara órdenes por id', () => {
    expect(sameOrder([{ id: '1' }, { id: '2' }], [{ id: '1' }, { id: '2' }])).toBe(true);
    expect(sameOrder([{ id: '1' }, { id: '2' }], [{ id: '2' }, { id: '1' }])).toBe(false);
  });
});
