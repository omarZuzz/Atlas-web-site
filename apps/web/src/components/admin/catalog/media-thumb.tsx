import Image from 'next/image';
import type { MediaFile } from '@atlas/shared';
import { mediaUrl } from '@/lib/media-url';

/** Miniatura de un archivo de la biblioteca en un listado (logo, portada). */
export function MediaThumb({ media, alt }: { media: MediaFile | null; alt: string }) {
  if (!media) return <span className="block size-12 rounded-[var(--radius-field)] bg-bg-soft" />;
  return (
    // Vienen de la API (otro origen); `images.unoptimized` evita procesarlas en cPanel.
    <Image
      src={mediaUrl(media.url)}
      alt={media.altText ?? alt}
      width={48}
      height={48}
      className="size-12 rounded-[var(--radius-field)] bg-bg-soft object-contain p-1"
    />
  );
}
