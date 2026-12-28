import { describe, expect, it } from 'vitest';
import {
  effectiveSlug,
  toEventRequest,
  validateRegion,
  validateSpecialEvent,
} from './destination-forms';

describe('formularios de regiones y eventos (HU-CRU-09)', () => {
  it('genera el slug del nombre si no se escribe', () => {
    expect(effectiveSlug({ name: 'Mediterráneo', slug: '' })).toBe('mediterraneo');
    expect(effectiveSlug({ name: 'Mediterráneo', slug: 'med' })).toBe('med');
  });

  it('valida nombre y slug como la API', () => {
    expect(validateRegion({ name: '', slug: '' })).toEqual({ name: 'required', slug: 'required' });
    expect(validateRegion({ name: 'Caribe', slug: 'Caribe Sur' })).toEqual({ slug: 'invalid' });
    expect(validateRegion({ name: 'x'.repeat(101), slug: 'x' })).toEqual({ name: 'tooLong' });
    expect(validateRegion({ name: 'Caribe', slug: '' })).toEqual({});
  });

  it('exige que el fin no sea anterior al inicio', () => {
    const base = { name: 'Cyber Day', slug: '', startsOn: '2027-06-04', endsOn: '2027-06-02' };
    expect(validateSpecialEvent(base)).toEqual({ endsOn: 'order' });
    expect(validateSpecialEvent({ ...base, endsOn: '2027-06-04' })).toEqual({});
    expect(toEventRequest({ ...base, endsOn: '' })).toEqual({
      name: 'Cyber Day',
      slug: 'cyber-day',
      startsOn: '2027-06-04',
      endsOn: null,
    });
  });
});
