'use client';

import Image from 'next/image';
import { useState } from 'react';
import { SHIP_GALLERY, type MediaFile } from '@atlas/shared';
import { MediaPicker } from '@/components/admin/media/media-picker';
import { shipsCopy } from '@/data/catalog-copy';
import { mediaUrl } from '@/lib/media-url';
import {
  addToGallery,
  moveInGallery,
  removeFromGallery,
  setGalleryCover,
  type GalleryItem,
} from './ship-form-state';

const copy = shipsCopy.gallery;
const iconButton =
  'grid size-8 place-items-center rounded-[var(--radius-field)] text-navy hover:bg-bg-soft disabled:opacity-40';

/**
 * HU-CRU-02 · criterio 1: galería de 4 a 12 fotos con una sola portada. Se ordena con las
 * flechas (accesible por teclado); el contador avisa cuántas faltan.
 */
export function ShipGalleryEditor({
  gallery,
  onChange,
  error,
  disabled,
}: {
  gallery: GalleryItem[];
  onChange: (gallery: GalleryItem[]) => void;
  error?: string;
  disabled?: boolean;
}) {
  const [notice, setNotice] = useState<string | null>(null);
  /** Remonta el selector tras cada foto, para que quede vacío y listo para la siguiente. */
  const [pickerKey, setPickerKey] = useState(0);

  const add = (media: MediaFile | null) => {
    if (!media) return;
    const result = addToGallery(gallery, media);
    setPickerKey((key) => key + 1);
    if ('error' in result) {
      setNotice(result.error === 'duplicate' ? copy.duplicate : copy.full(SHIP_GALLERY.max));
      return;
    }
    setNotice(null);
    onChange(result.gallery);
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs text-gray-600">{copy.hint}</p>
      <p aria-live="polite" className={`text-sm font-bold ${error ? 'text-danger' : 'text-navy'}`}>
        {copy.count(gallery.length, SHIP_GALLERY.max)}
        {error ? ` · ${error}` : ''}
      </p>
      {gallery.length > 0 ? (
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {gallery.map((item, index) => {
            const n = index + 1;
            return (
              <li
                key={item.media.id}
                className={`flex flex-col gap-2 rounded-card border p-2 ${
                  item.isCover ? 'border-navy' : 'border-gray-200'
                }`}
              >
                {/* Vienen de la API (otro origen); `images.unoptimized` evita procesarlas en cPanel. */}
                <Image
                  src={mediaUrl(item.media.url)}
                  alt={item.media.altText ?? copy.photoAlt(n)}
                  width={item.media.width ?? 320}
                  height={item.media.height ?? 200}
                  className="aspect-[16/10] w-full rounded-[var(--radius-field)] bg-bg-soft object-cover"
                />
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-sm text-navy">
                    <input
                      type="radio"
                      name="ship-cover"
                      checked={item.isCover}
                      disabled={disabled}
                      onChange={() => onChange(setGalleryCover(gallery, index))}
                      aria-label={copy.coverLabel(n)}
                    />
                    {item.isCover ? <strong>{copy.cover}</strong> : `${n}`}
                  </label>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      className={iconButton}
                      disabled={disabled || index === 0}
                      aria-label={copy.up(n)}
                      onClick={() => onChange(moveInGallery(gallery, index, index - 1))}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className={iconButton}
                      disabled={disabled || index === gallery.length - 1}
                      aria-label={copy.down(n)}
                      onClick={() => onChange(moveInGallery(gallery, index, index + 1))}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className={`${iconButton} text-danger`}
                      disabled={disabled}
                      aria-label={copy.remove(n)}
                      onClick={() => onChange(removeFromGallery(gallery, index))}
                    >
                      ×
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      ) : null}
      {gallery.length < SHIP_GALLERY.max ? (
        <MediaPicker
          key={pickerKey}
          profile="photo"
          label={copy.add}
          value={null}
          onChange={add}
          disabled={disabled}
        />
      ) : null}
      {notice ? (
        <p role="alert" className="text-xs text-danger">
          {notice}
        </p>
      ) : null}
    </div>
  );
}
