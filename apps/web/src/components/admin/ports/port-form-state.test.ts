import { describe, expect, it } from 'vitest';
import type { MediaFile } from '@atlas/shared';
import { addToMediaList, removeFromMediaList } from '@/components/admin/catalog/media-list-state';
import { toPortDraft, toPortRequest, validatePort } from './port-form-state';

const photo = (id: string): MediaFile => ({
  id,
  url: `/api/v1/media/files/${id}.jpg`,
  originalName: `${id}.jpg`,
  mimeType: 'image/jpeg',
  sizeBytes: 300_000,
  width: 1600,
  height: 1000,
  altText: null,
  createdAt: '2026-12-01T00:00:00.000Z',
});

const miami = () => ({
  ...toPortDraft(undefined, 'Miami'),
  countryCode: 'US',
  images: [photo('a')],
});

describe('formulario de puerto (HU-CRU-04)', () => {
  it('es válido y arma la petición con las imágenes en orden', () => {
    expect(validatePort(miami())).toEqual({});
    expect(toPortRequest({ ...miami(), images: [photo('b'), photo('a')] })).toEqual({
      name: 'Miami',
      countryCode: 'US',
      shortDescription: null,
      mapUrl: null,
      mediaIds: ['b', 'a'],
    });
  });

  it('exige país de la lista, URL válida y al menos una imagen', () => {
    const errors = validatePort({ ...miami(), countryCode: 'XX', mapUrl: 'mapa', images: [] });
    expect(errors).toEqual({
      countryCode: 'invalid',
      mapUrl: 'invalid',
      images: 'Faltan 1 imagen(es): el mínimo es 1.',
    });
  });

  it('el carrusel no repite imágenes ni pasa del máximo', () => {
    const items = [photo('a'), photo('b')];
    expect(addToMediaList(items, photo('a'), 5)).toEqual({ error: 'duplicate' });
    expect(addToMediaList(items, photo('c'), 2)).toEqual({ error: 'full' });
    expect(removeFromMediaList(items, 0).map((m) => m.id)).toEqual(['b']);
  });
});
