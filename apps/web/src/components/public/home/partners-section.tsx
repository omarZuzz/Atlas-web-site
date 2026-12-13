import type { PublicPackageFilters } from '@atlas/shared';
import Image from 'next/image';
import Link from 'next/link';
import { partnersCopy } from '@/data/home-copy';
import { mediaUrl } from '@/lib/media-url';
import { priceLabel } from '@/lib/package-card';
import { ChevronRightIcon, PlusIcon } from '../public-icons';
import { PartnersStrip } from './partners-strip';

type CruiseLine = PublicPackageFilters['cruiseLines'][number];

/** Sección navy: logos de partners y navieras con cruceros a la venta (D-80). */
export function PartnersSection({ cruiseLines }: { cruiseLines: CruiseLine[] }) {
  return (
    <section aria-labelledby="partners-title" className="bg-navy py-16 text-white">
      <header className="site-container text-center">
        <p className="text-lg font-bold text-gold md:text-xl">{partnersCopy.eyebrow}</p>
        <h2
          id="partners-title"
          className="mt-2 font-serif text-[clamp(40px,4.2vw,80px)] font-bold leading-[0.95]"
        >
          {partnersCopy.title}
        </h2>
      </header>

      <PartnersStrip />

      {cruiseLines.length > 0 && (
        <div className="site-container">
          <header className="mt-12 text-center">
            <h3 className="text-3xl font-bold leading-relaxed text-gold md:text-4xl">
              {partnersCopy.cruiseLinesTitle}
            </h3>
            <p className="text-xl leading-relaxed md:-mt-2 md:text-[28px]">
              {partnersCopy.cruiseLinesSubtitle}
            </p>
          </header>
          <ul className="mt-8 grid items-center gap-8 md:grid-cols-2 xl:grid-cols-4">
            {cruiseLines.map((line) => (
              <li key={line.id}>
                <CruiseLineCard line={line} />
              </li>
            ))}
          </ul>
          <div className="mt-12 flex justify-center">
            <Link
              href={partnersCopy.seeAll.href}
              className="inline-flex h-[47px] min-w-[249px] items-center justify-center gap-2 rounded-pill bg-gold px-6 text-lg font-black text-white transition hover:brightness-110"
            >
              <span className="optical-center">{partnersCopy.seeAll.label}</span>
              <PlusIcon className="size-3" />
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}

function CruiseLineCard({ line }: { line: CruiseLine }) {
  const price = priceLabel(line.minPriceUsd);
  return (
    <Link
      href={`/buscar?cruiseLine=${encodeURIComponent(line.id)}`}
      className="group flex h-[148px] items-center gap-4 rounded-cruise bg-white pl-3 pr-4 text-navy transition-[height,box-shadow] hover:h-[181px] hover:shadow-lift"
    >
      <span className="relative grid size-32 shrink-0 place-items-center overflow-hidden rounded-feature bg-bg-soft">
        {line.logo ? (
          <Image
            src={mediaUrl(line.logo.url)}
            alt=""
            fill
            sizes="128px"
            className="object-contain p-3"
          />
        ) : (
          <span aria-hidden className="font-serif text-4xl font-bold text-navy/40">
            {line.name.charAt(0)}
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-5">
        <span className="font-serif text-2xl font-bold leading-7">{line.name}</span>
        <span className="flex flex-col gap-1 text-lg font-bold leading-tight">
          <span className="text-gray-400">{partnersCopy.departures(line.departureCount)}</span>
          {price && <span className="text-gold-deep">{partnersCopy.from(price)}</span>}
        </span>
      </span>
      <ChevronRightIcon className="size-5 shrink-0 text-gray-400" />
    </Link>
  );
}
