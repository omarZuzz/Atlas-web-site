import { describe, expect, it } from 'vitest';
import { conditionBlocks } from '@atlas/shared';
import { validateConditionBody } from './condition-template-state';

describe('plantilla general de condiciones (HU-CRU-08, D-44)', () => {
  it('separa párrafos con línea en blanco y agrupa las viñetas "- "', () => {
    const text = 'Documentos:\n- Pasaporte vigente\n- Visados\r\n\r\nItinerario sujeto\na cambios.';
    expect(conditionBlocks(text)).toEqual([
      { type: 'paragraph', text: 'Documentos:' },
      { type: 'list', items: ['Pasaporte vigente', 'Visados'] },
      { type: 'paragraph', text: 'Itinerario sujeto\na cambios.' },
    ]);
  });

  it('exige texto y respeta el máximo', () => {
    expect(validateConditionBody('   ')).toBe('required');
    expect(validateConditionBody('x'.repeat(10001))).toBe('tooLong');
    expect(validateConditionBody('Texto')).toBeNull();
  });
});
