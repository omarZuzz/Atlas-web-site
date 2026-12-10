import { describe, expect, it } from 'vitest';
import type { ExchangeSettings } from '@atlas/shared';
import { isDirty, previewFor, toDraft, toRequest, validateDraft } from './exchange-settings-state';

const automatic: ExchangeSettings = {
  spreadPct: 2,
  rounding: 'THOUSAND',
  manualRate: null,
  current: {
    rate: '950.0000',
    spreadPct: 2,
    rounding: 'THOUSAND',
    referenceAt: '2026-12-09T03:00:00.000Z',
    source: 'mindicador.cl',
    isManual: false,
  },
};

const manual: ExchangeSettings = {
  ...automatic,
  manualRate: '980.5000',
  current: { ...automatic.current!, rate: '980.5000', source: 'manual', isManual: true },
};

describe('formulario de tipo de cambio (HU-CRU-41)', () => {
  it('parte de lo guardado, con coma decimal', () => {
    expect(toDraft(manual)).toEqual({
      spreadPct: '2',
      rounding: 'THOUSAND',
      manualEnabled: true,
      manualRate: '980,5',
    });
    expect(isDirty(manual, toDraft(manual))).toBe(false);
  });

  it('valida igual que la API', () => {
    const base = toDraft(automatic);
    expect(validateDraft({ ...base, spreadPct: '10,5' })).toEqual({ spreadPct: 'range' });
    expect(validateDraft({ ...base, spreadPct: '1,234' })).toEqual({ spreadPct: 'decimals' });
    expect(validateDraft({ ...base, spreadPct: '' })).toEqual({ spreadPct: 'required' });
    expect(validateDraft({ ...base, manualEnabled: true, manualRate: '300' })).toEqual({
      manualRate: 'range',
    });
    expect(validateDraft({ ...base, manualEnabled: false, manualRate: 'x' })).toEqual({});
  });

  it('arma la petición con números y null si no hay valor manual', () => {
    const draft = { ...toDraft(automatic), spreadPct: '1,5', manualRate: '999' };
    expect(toRequest(draft)).toEqual({ spreadPct: 1.5, rounding: 'THOUSAND', manualRate: null });
    expect(toRequest({ ...draft, manualEnabled: true })).toMatchObject({ manualRate: 999 });
  });

  it('la vista previa usa lo que hay en el formulario (799 USD × 950 × 1,02 → $775.000)', () => {
    expect(previewFor(automatic, toDraft(automatic))).toEqual({ rate: '950.0000', clp: 775_000 });
    expect(previewFor(automatic, { ...toDraft(automatic), rounding: 'TEN_THOUSAND' })?.clp).toBe(
      780_000,
    );
    expect(
      previewFor(automatic, { ...toDraft(automatic), manualEnabled: true, manualRate: '1000' }),
    ).toEqual({ rate: '1000', clp: 815_000 });
  });

  it('sin un valor con qué calcular no muestra vista previa', () => {
    expect(previewFor(manual, { ...toDraft(manual), manualEnabled: false })).toBeNull();
    expect(previewFor({ ...automatic, current: null }, toDraft(automatic))).toBeNull();
    expect(previewFor(automatic, { ...toDraft(automatic), spreadPct: '50' })).toBeNull();
  });
});
