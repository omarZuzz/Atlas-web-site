import type { PublicPackageDetail } from '@atlas/shared';
import Image from 'next/image';
import { cruiseCopy } from '@/data/cruise-copy';
import { mediaUrl } from '@/lib/media-url';

/** Cabecera de la ficha: portada del paquete (o del barco) bajo el header, con región y título. */
export function CruiseHero({ detail }: { detail: PublicPackageDetail }) {
  const cover = detail.cover ?? detail.ship.cover;
  return (
    <section className="relative isolate flex min-h-[420px] items-end overflow-hidden text-white md:min-h-[490px]">
      <Image
        src={cover ? mediaUrl(cover.url) : cruiseCopy.fallbackImage}
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-20 object-cover"
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-navy/30" />
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[260px] bg-gradient-hero-top" />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-r from-navy/85 via-navy/45 to-transparent"
      />
      <div className="site-container pb-14 pt-48">
        <p className="optical-center text-lg font-bold uppercase text-shadow-photo md:text-2xl">
          {cruiseCopy.eyebrow(detail.region.name, detail.cruiseLine.name)}
        </p>
        <h1 className="mt-2 max-w-4xl font-serif text-[clamp(40px,5vw,76px)] font-bold leading-[1.02] text-shadow-hero">
          {detail.title}
        </h1>
        {(detail.badges.length > 0 || detail.specialEvent) && (
          <ul className="mt-5 flex flex-wrap gap-2">
            {[...(detail.specialEvent ? [detail.specialEvent] : []), ...detail.badges].map(
              (badge) => (
                <li
                  key={badge}
                  className="optical-center flex h-8 items-center rounded-pill bg-gold-bright px-4 text-sm font-black text-navy"
                >
                  {badge}
                </li>
              ),
            )}
          </ul>
        )}
      </div>
    </section>
  );
}
