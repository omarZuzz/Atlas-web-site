'use client';

import type { PublicImage } from '@atlas/shared';
import Image from 'next/image';
import { useState } from 'react';
import { cruiseCopy } from '@/data/cruise-copy';
import { mediaUrl } from '@/lib/media-url';

/** Galería del Figma: una foto grande y miniaturas que la cambian. */
export function Gallery({ images }: { images: PublicImage[] }) {
  const [index, setIndex] = useState(0);
  const main = images[index];
  if (!main) return null;

  return (
    <div aria-label={cruiseCopy.gallery.label} role="group">
      <div className="relative aspect-[16/9] overflow-hidden rounded-[23px] bg-navy">
        <Image
          src={mediaUrl(main.url)}
          alt={main.altText ?? ''}
          fill
          sizes="(min-width: 1024px) 680px, 100vw"
          className="object-cover"
        />
      </div>
      {images.length > 1 && (
        <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {images.map((image, i) => (
            <li key={image.url}>
              <button
                type="button"
                aria-pressed={i === index}
                aria-label={cruiseCopy.gallery.show(i + 1)}
                onClick={() => setIndex(i)}
                className={`relative block aspect-[4/3] w-full overflow-hidden rounded-[18px] bg-navy transition ${i === index ? 'outline outline-[3px] -outline-offset-[3px] outline-gold' : 'opacity-80 hover:opacity-100'}`}
              >
                <Image
                  src={mediaUrl(image.url)}
                  alt=""
                  fill
                  sizes="170px"
                  className="object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
