import type { PublicPackageCard as Card } from '@atlas/shared';
import Image from 'next/image';
import Link from 'next/link';
import { packageCardCopy } from '@/data/home-copy';
import { mediaUrl } from '@/lib/media-url';
import { priceLabel, routeLabel } from '@/lib/package-card';
import { PlusIcon } from '../public-icons';

/** Ancho en los carruseles del inicio; el buscador la estira a su columna de la grilla. */
const CAROUSEL_WIDTH = 'w-[min(338px,80vw)] shrink-0 snap-start';

/** Tarjeta de crucero del inicio (338 × 450 en el Figma): foto, ruta, duración, barco y precio. */
export function PackageCard({
  card,
  layout = 'carousel',
}: {
  card: Card;
  layout?: 'carousel' | 'grid';
}) {
  const href = `/cruceros/${card.slug}`;
  const price = priceLabel(card.minPriceUsd);
  const tags = [
    packageCardCopy.cruiseType[card.cruiseType],
    card.cruiseLine.name,
    card.ship.name,
    ...card.badges,
  ];

  return (
    <article
      className={`group flex ${layout === 'carousel' ? CAROUSEL_WIDTH : 'w-full'} flex-col overflow-hidden rounded-card bg-white transition hover:-translate-y-0.5 hover:shadow-card-hover`}
    >
      <div className="relative h-[226px] overflow-hidden rounded-card bg-navy">
        {card.cover && (
          <Image
            src={mediaUrl(card.cover.url)}
            alt=""
            fill
            sizes="338px"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}
        <p className="optical-center absolute inset-x-0 bottom-0 flex h-[33px] items-center truncate bg-gold px-6 text-xs text-white">
          {routeLabel(card.ports)}
        </p>
      </div>

      <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
        <p className="optical-center flex items-center gap-2 text-sm text-gray-600">
          <Image src="/icons/icon-clock.svg" alt="" width={20} height={13} className="-mt-1" />
          {packageCardCopy.duration(card.durationDays, card.durationNights)}
        </p>
        <h3 className="mt-3 line-clamp-2 min-h-12 text-base font-bold leading-6 text-navy">
          <Link href={href} className="hover:underline">
            {card.title}
          </Link>
        </h3>
        <ul className="mt-2 flex flex-wrap gap-1">
          {tags.map((tag) => (
            <li
              key={tag}
              className="optical-center flex h-[27px] items-center rounded-pill border border-gold-bright px-2.5 text-[10px] font-light text-gray-600"
            >
              {tag}
            </li>
          ))}
        </ul>

        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <p className="flex flex-col leading-tight">
            <small className="text-[11px] font-light text-gray-400">{packageCardCopy.from}</small>
            <strong className="optical-center text-lg font-black text-navy">
              {price ?? packageCardCopy.noPrice}
            </strong>
            <small className="text-[11px] font-light text-gray-400">
              {packageCardCopy.perPerson}
            </small>
          </p>
          <Link
            href={href}
            aria-label={packageCardCopy.bookLabel(card.title)}
            className="inline-flex h-[37px] items-center gap-1.5 rounded-pill bg-navy px-5 text-sm font-black text-white transition hover:brightness-110"
          >
            <span className="optical-center">{packageCardCopy.book}</span>
            <PlusIcon className="size-3" />
          </Link>
        </div>
      </div>
    </article>
  );
}
