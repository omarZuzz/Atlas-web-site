import { describe, expect, it } from 'vitest';
import type { MediaFile } from '@atlas/shared';
import {
  addToGallery,
  moveInGallery,
  previewSpaceRatio,
  removeFromGallery,
  setGalleryCover,
  toShipDraft,
  toShipRequest,
  validateShip,
  type ShipDraft,
} from './ship-form-state';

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

const meraviglia = (): ShipDraft => ({
  ...toShipDraft(),
  cruiseLineId: 'line-1',
  name: 'MSC Meraviglia',
  description: 'Barco de la clase Meraviglia.',
  yearBuilt: '2017',
  tonnage: '155873',
  maxPassengers: '4100',
  lengthFt: '1.036,5',
  gallery: ['a', 'b', 'c', 'd'].map((id, i) => ({ media: photo(id), isCover: i === 0 })),
});

describe('formulario de barco (HU-CRU-02)', () => {
  it('MSC Meraviglia es válido, el ratio previo es 38 y arma la petición', () => {
    const draft = meraviglia();
    expect(validateShip(draft, 2026)).toEqual({});
    expect(previewSpaceRatio(draft)).toBe(38);
    expect(toShipRequest(draft)).toMatchObject({
      yearBuilt: 2017,
      yearRenovated: null,
      tonnage: 155_873,
      lengthFt: '1036.5',
      images: [
        { mediaId: 'a', isCover: true },
        { mediaId: 'b', isCover: false },
        { mediaId: 'c', isCover: false },
        { mediaId: 'd', isCover: false },
      ],
    });
  });

  it('con 3 fotos usa el mismo mensaje que la API', () => {
    const draft = { ...meraviglia(), gallery: meraviglia().gallery.slice(0, 3) };
    expect(validateShip(draft, 2026).gallery).toBe('Faltan 1 foto(s): el mínimo es 4.');
  });

  it('valida años, enteros positivos, medidas y video', () => {
    const errors = validateShip(
      {
        ...meraviglia(),
        yearBuilt: '2027',
        yearRenovated: '2016',
        tonnage: '0',
        crew: '1,5',
        beamFt: '12,345',
        videoUrl: 'https://example.com/v',
      },
      2026,
    );
    expect(errors).toMatchObject({
      yearBuilt: 'year',
      tonnage: 'positive',
      crew: 'positive',
      beamFt: 'measure',
      videoUrl: 'videoUrl',
    });
    expect(validateShip({ ...meraviglia(), yearRenovated: '2016' }, 2026).yearRenovated).toBe(
      'yearOrder',
    );
  });

  it('el tonelaje es obligatorio en un barco marítimo y opcional en uno fluvial (D-86)', () => {
    const sinTonelaje = { ...meraviglia(), tonnage: '' };
    expect(validateShip(sinTonelaje, 2026).tonnage).toBe('required');
    const fluvial = { ...sinTonelaje, cruiseType: 'RIVER' as const };
    expect(validateShip(fluvial, 2026)).toEqual({});
    expect(previewSpaceRatio(fluvial)).toBeNull();
    expect(toShipRequest(fluvial)).toMatchObject({ cruiseType: 'RIVER', tonnage: null });
    expect(validateShip({ ...fluvial, tonnage: '0' }, 2026).tonnage).toBe('positive');
  });

  it('acepta enlaces de YouTube y Vimeo', () => {
    for (const url of [
      'https://www.youtube.com/watch?v=abc123XYZ',
      'https://youtu.be/abc123XYZ',
      'https://vimeo.com/123456',
    ]) {
      expect(validateShip({ ...meraviglia(), videoUrl: url }, 2026).videoUrl).toBeUndefined();
    }
  });
});

describe('galería', () => {
  it('la primera foto es portada; no repite fotos ni pasa de 12', () => {
    const first = addToGallery([], photo('a'));
    expect(first).toEqual({ gallery: [{ media: photo('a'), isCover: true }] });
    if (!('gallery' in first)) throw new Error('esperaba galería');
    expect(addToGallery(first.gallery, photo('a'))).toEqual({ error: 'duplicate' });
    const full = Array.from({ length: 12 }, (_, i) => ({
      media: photo(`p${i}`),
      isCover: i === 0,
    }));
    expect(addToGallery(full, photo('x'))).toEqual({ error: 'full' });
  });

  it('al quitar la portada pasa a serlo la primera; se puede cambiar y mover', () => {
    const gallery = meraviglia().gallery;
    const removed = removeFromGallery(gallery, 0);
    expect(removed.map((i) => [i.media.id, i.isCover])).toEqual([
      ['b', true],
      ['c', false],
      ['d', false],
    ]);
    const covered = setGalleryCover(removed, 2);
    expect(covered.filter((i) => i.isCover).map((i) => i.media.id)).toEqual(['d']);
    expect(moveInGallery(covered, 2, 0).map((i) => i.media.id)).toEqual(['d', 'b', 'c']);
  });
});
