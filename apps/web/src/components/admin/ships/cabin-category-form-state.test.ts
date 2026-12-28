import { describe, expect, it } from 'vitest';
import { toCabinDraft, toCabinRequest, validateCabin } from './cabin-category-form-state';

const interior = () => ({ ...toCabinDraft(), name: 'Interior', sizeMin: '17', sizeMax: '22,5' });

describe('formulario de categoría de cabina (HU-CRU-03)', () => {
  it('es válido y arma la petición con los tamaños en formato de la API', () => {
    expect(validateCabin(interior())).toEqual({});
    expect(toCabinRequest(interior())).toEqual({
      name: 'Interior',
      description: null,
      sizeMinM2: '17',
      sizeMaxM2: '22.5',
      mediaId: null,
    });
  });

  it('nombre obligatorio, tamaños válidos y máximo ≥ mínimo', () => {
    expect(validateCabin({ ...interior(), name: ' ' }).name).toBe('required');
    expect(validateCabin({ ...interior(), sizeMin: '12345' }).sizeMin).toBe('size');
    expect(validateCabin({ ...interior(), sizeMin: '30', sizeMax: '20' }).sizeMax).toBe(
      'sizeOrder',
    );
    expect(validateCabin({ ...interior(), sizeMin: '', sizeMax: '' })).toEqual({});
  });
});
