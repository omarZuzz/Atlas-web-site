'use client';

import Image from 'next/image';
import { useState } from 'react';
import type { MediaFile, MediaProfile } from '@atlas/shared';
import { MediaPicker } from '@/components/admin/media/media-picker';
import { mediaUrl } from '@/lib/media-url';
import { addToMediaList, moveInMediaList, removeFromMediaList } from './media-list-state';

export interface MediaListCopy {
  hint: string;
  add: string;
  count: (count: number, max: number) => string;
  up: (n: number) => string;
  down: (n: number) => string;
  remove: (n: number) => string;
  photoAlt: (n: number) => string;
  main: string;
  duplicate: string;
  full: (max: number) => string;
}

const iconButton =
  'grid size-8 place-items-center rounded-[var(--radius-field)] text-navy hover:bg-bg-soft disabled:opacity-40';

/**
 * Lista ordenada de imágenes de la biblioteca (carrusel de un puerto): la primera es la
 * principal, se ordena con flechas (teclado) y el contador avisa el mínimo y el máximo.
 */
export function MediaListEditor({
  items,
  onChange,
  max,
  profile,
  copy,
  error,
  disabled,
}: {
  items: MediaFile[];
  onChange: (items: MediaFile[]) => void;
  max: number;
  profile: MediaProfile;
  copy: MediaListCopy;
  error?: string;
  disabled?: boolean;
}) {
  const [notice, setNotice] = useState<string | null>(null);
  /** Remonta el selector tras cada imagen, para que quede vacío y listo para la siguiente. */
  const [pickerKey, setPickerKey] = useState(0);

  const add = (media: MediaFile | null) => {
    if (!media) return;
    const result = addToMediaList(items, media, max);
    setPickerKey((key) => key + 1);
    if ('error' in result) {
      setNotice(result.error === 'duplicate' ? copy.duplicate : copy.full(max));
      return;
    }
    setNotice(null);
    onChange(result.items);
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs text-gray-600">{copy.hint}</p>
      <p aria-live="polite" className={`text-sm font-bold ${error ? 'text-danger' : 'text-navy'}`}>
        {copy.count(items.length, max)}
        {error ? ` · ${error}` : ''}
      </p>
      {items.length > 0 ? (
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((media, index) => {
            const n = index + 1;
            return (
              <li
                key={media.id}
                className={`flex flex-col gap-2 rounded-card border p-2 ${
                  index === 0 ? 'border-navy' : 'border-gray-200'
                }`}
              >
                {/* Vienen de la API (otro origen); `images.unoptimized` evita procesarlas en cPanel. */}
                <Image
                  src={mediaUrl(media.url)}
                  alt={media.altText ?? copy.photoAlt(n)}
                  width={media.width ?? 320}
                  height={media.height ?? 200}
                  className="aspect-[16/10] w-full rounded-[var(--radius-field)] bg-bg-soft object-cover"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm text-navy">
                    {index === 0 ? <strong>{copy.main}</strong> : n}
                  </span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      className={iconButton}
                      disabled={disabled || index === 0}
                      aria-label={copy.up(n)}
                      onClick={() => onChange(moveInMediaList(items, index, index - 1))}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className={iconButton}
                      disabled={disabled || index === items.length - 1}
                      aria-label={copy.down(n)}
                      onClick={() => onChange(moveInMediaList(items, index, index + 1))}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className={`${iconButton} text-danger`}
                      disabled={disabled}
                      aria-label={copy.remove(n)}
                      onClick={() => onChange(removeFromMediaList(items, index))}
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
      {items.length < max ? (
        <MediaPicker
          key={pickerKey}
          profile={profile}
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
