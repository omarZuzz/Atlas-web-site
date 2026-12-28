import { conditionBlocks, formatTierRange, type PublicPackageDetail } from '@atlas/shared';
import Image from 'next/image';
import { cruiseCopy } from '@/data/cruise-copy';
import { arrivesNextDay, hotelStayLabel, penaltyLabel } from '@/lib/cruise-detail';
import { formatCalendarDate, formatUsd } from '@/lib/format';
import { mediaUrl } from '@/lib/media-url';
import { PublicPrice } from '../currency/public-price';
import { ArrowUpRightIcon, CheckCircleIcon, PlusIcon } from '../public-icons';
import { SectionTitle } from './section-title';

type Detail = PublicPackageDetail;

/** Texto plano con párrafos y viñetas "- " (D-44), sin HTML. */
export function PlainText({ text, className = '' }: { text: string; className?: string }) {
  return (
    <div className={`flex flex-col gap-3 leading-7 ${className}`}>
      {conditionBlocks(text).map((block, i) =>
        block.type === 'paragraph' ? (
          <p key={i} className="whitespace-pre-line">
            {block.text}
          </p>
        ) : (
          <ul key={i} className="list-disc pl-5">
            {block.items.map((item, j) => (
              <li key={j}>{item}</li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}

export function Overview({ detail }: { detail: Detail }) {
  return (
    <div>
      <p className="flex items-center gap-2 text-sm text-gray-600">
        <Image src="/icons/icon-clock.svg" alt="" width={20} height={13} className="-mt-1" />
        <span className="optical-center">
          {cruiseCopy.duration(detail.durationDays, detail.durationNights)} ·{' '}
          {cruiseCopy.departurePort(detail.departurePort.name)}
        </span>
      </p>
      {detail.summary && (
        <p className="mt-4 text-xl font-bold leading-8 text-navy">{detail.summary}</p>
      )}
      {detail.description && <PlainText text={detail.description} className="mt-4" />}
    </div>
  );
}

export function ShipCard({ ship, cruiseLine }: Pick<Detail, 'ship' | 'cruiseLine'>) {
  const copy = cruiseCopy.ship;
  const facts = [
    copy.cruiseType[ship.cruiseType],
    ship.yearRenovated
      ? `${copy.built(ship.yearBuilt)}, ${copy.renovated(ship.yearRenovated)}`
      : copy.built(ship.yearBuilt),
    // D-86: los barcos fluviales pueden no informar el tonelaje.
    ...(ship.tonnage !== null ? [copy.tonnage(ship.tonnage)] : []),
    copy.passengers(ship.maxPassengers),
    ...(ship.spaceRatio ? [copy.spaceRatio(ship.spaceRatio)] : []),
  ];
  return (
    <section aria-labelledby="barco-title" className="mt-8 rounded-[23px] bg-bg-soft p-6">
      <SectionTitle id="barco-title">{copy.title}</SectionTitle>
      <div className="mt-3 flex items-center gap-4">
        {cruiseLine.logo && (
          <span className="relative size-16 shrink-0 overflow-hidden rounded-[14px] bg-white">
            <Image
              src={mediaUrl(cruiseLine.logo.url)}
              alt={cruiseLine.name}
              fill
              sizes="64px"
              className="object-contain p-2"
            />
          </span>
        )}
        <p>
          <span className="block font-serif text-2xl font-bold text-navy">{ship.name}</span>
          <span className="block text-sm">{cruiseLine.name}</span>
        </p>
      </div>
      <ul className="mt-4 flex flex-wrap gap-2">
        {facts.map((fact) => (
          <li
            key={fact}
            className="optical-center flex h-[27px] items-center rounded-pill border border-gold-bright bg-white px-3 text-xs"
          >
            {fact}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Brochure({ url }: { url: string }) {
  const copy = cruiseCopy.brochure;
  return (
    <section aria-labelledby="fichas-title">
      <SectionTitle id="fichas-title">{copy.title}</SectionTitle>
      <a
        href={mediaUrl(url)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-flex items-center gap-2 rounded-pill border border-gold-bright bg-white px-5 py-3 font-bold text-navy transition hover:bg-gold-bright/15"
      >
        <span className="optical-center">{copy.link}</span>
        <ArrowUpRightIcon className="size-4" />
        <span className="sr-only">{copy.newTab}</span>
      </a>
    </section>
  );
}

/** Vuelos (D-56), hotel y traslados de la salida elegida. */
export function Travel({
  detail,
  stays,
}: {
  detail: Pick<Detail, 'includesFlights' | 'flights' | 'transfers'>;
  stays: Detail['hotelStays'];
}) {
  const flights = detail.includesFlights ? detail.flights : [];
  if (flights.length === 0 && stays.length === 0 && detail.transfers.length === 0) return null;
  return (
    <div className="flex flex-col gap-8">
      {flights.length > 0 && (
        <section aria-labelledby="vuelos-title">
          <SectionTitle id="vuelos-title">{cruiseCopy.flights.title}</SectionTitle>
          <ul className="mt-4 flex flex-col gap-3">
            {flights.map((flight) => (
              <li
                key={`${flight.segmentType}-${flight.departsAtLocal}`}
                className="rounded-[18px] bg-white p-4"
              >
                <p className="text-xs font-bold uppercase text-gold-deep">
                  {cruiseCopy.flights[flight.segmentType]}
                </p>
                <p className="font-bold text-navy">{flight.airlineName}</p>
                <p className="text-sm">
                  {formatCalendarDate(flight.departsAtLocal.slice(0, 10))}{' '}
                  {flight.departsAtLocal.slice(11, 16)}
                  {flight.arrivalTime && <> · {cruiseCopy.flights.arrives(flight.arrivalTime)}</>}
                  {arrivesNextDay(flight) && (
                    <strong className="ml-1 text-gold-deep">{cruiseCopy.flights.nextDay}</strong>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {(stays.length > 0 || detail.transfers.length > 0) && (
        <section aria-labelledby="hotel-title">
          <SectionTitle id="hotel-title">{cruiseCopy.hotel.title}</SectionTitle>
          <ul className="mt-4 flex flex-col gap-3">
            {stays.map((stay) => (
              <li
                key={`${stay.hotelName}-${stay.checkInDate}`}
                className="rounded-[18px] bg-white p-4"
              >
                <p className="text-navy">{hotelStayLabel(stay)}</p>
                {stay.boardBasis && (
                  <p className="text-sm">{cruiseCopy.hotel.board(stay.boardBasis)}</p>
                )}
              </li>
            ))}
            {detail.transfers.length > 0 && (
              <li className="rounded-[18px] bg-white p-4">
                <p className="text-xs font-bold uppercase text-gold-deep">
                  {cruiseCopy.hotel.transfers}
                </p>
                <ul className="mt-1 list-disc pl-5 text-sm">
                  {detail.transfers.map((route) => (
                    <li key={route}>{route}</li>
                  ))}
                </ul>
              </li>
            )}
          </ul>
        </section>
      )}
    </div>
  );
}

export function Inclusions({ detail }: { detail: Pick<Detail, 'inclusions' | 'tips'> }) {
  const included = detail.inclusions.filter((item) => item.kind === 'INCLUDED');
  const excluded = detail.inclusions.filter((item) => item.kind === 'EXCLUDED');
  const { tips } = detail;
  const showTips = !tips.included && (tips.prepaidPerNightUsd || tips.onboardPerNightUsd);
  if (included.length === 0 && excluded.length === 0 && !showTips) return null;

  const column = (
    id: string,
    title: string,
    items: Detail['inclusions'],
    icon: 'check' | 'cross',
  ) =>
    items.length > 0 && (
      <section aria-labelledby={id} className="rounded-[23px] bg-white p-6 shadow-card">
        <h3 id={id} className="font-slab text-2xl font-bold text-navy">
          {title}
        </h3>
        <ul className="mt-4 flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.label} className="flex gap-3">
              {icon === 'check' ? (
                <CheckCircleIcon className="mt-0.5 size-5 shrink-0 text-gold-deep" />
              ) : (
                <PlusIcon className="mt-0.5 size-5 shrink-0 rotate-45 text-gray-400" />
              )}
              <span>
                <span className="block font-bold text-navy">{item.label}</span>
                {item.detail && <span className="block text-sm">{item.detail}</span>}
              </span>
            </li>
          ))}
        </ul>
      </section>
    );

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {column('incluye-title', cruiseCopy.inclusions.included, included, 'check')}
      {column('no-incluye-title', cruiseCopy.inclusions.excluded, excluded, 'cross')}
      {showTips && (
        <section
          aria-labelledby="propinas-title"
          className="rounded-[23px] bg-white p-6 shadow-card"
        >
          <h3 id="propinas-title" className="font-slab text-2xl font-bold text-navy">
            {cruiseCopy.tips.title}
          </h3>
          <p className="mt-2">{cruiseCopy.tips.notIncluded}</p>
          <ul className="mt-2 text-sm">
            {tips.prepaidPerNightUsd && (
              <li>{cruiseCopy.tips.prepaid(formatUsd(Number(tips.prepaidPerNightUsd)))}</li>
            )}
            {tips.onboardPerNightUsd && (
              <li>{cruiseCopy.tips.onboard(formatUsd(Number(tips.onboardPerNightUsd)))}</li>
            )}
          </ul>
        </section>
      )}
    </div>
  );
}

/** Adicionales (HU-CRU-23); el ligado a una tarifa recibe el enlace desde la tabla. */
export function Extras({ extras }: { extras: Detail['extras'] }) {
  if (extras.length === 0) return null;
  return (
    <section aria-labelledby="adicionales-title">
      <SectionTitle id="adicionales-title">{cruiseCopy.extras.title}</SectionTitle>
      <ul className="mt-4 grid gap-4 md:grid-cols-2">
        {extras.map((extra) => (
          <li
            key={extra.name}
            id={extra.variantId ? `adicional-${extra.variantId}` : undefined}
            className="scroll-mt-40 rounded-[18px] bg-white p-5 shadow-card"
          >
            <p className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-bold text-navy">{extra.name}</span>
              {extra.priceUsd && (
                <PublicPrice usd={extra.priceUsd} className="font-black text-navy" />
              )}
            </p>
            {extra.description && <p className="mt-1 text-sm">{extra.description}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Conditions({ text }: { text: string }) {
  return (
    <section aria-labelledby="condiciones-title">
      <SectionTitle id="condiciones-title">{cruiseCopy.conditions.title}</SectionTitle>
      <PlainText text={text} className="mt-4 text-sm" />
    </section>
  );
}

export function Cancellation({
  tiers,
  includesFlights,
}: {
  tiers: Detail['cancellationTiers'];
  includesFlights: boolean;
}) {
  if (tiers.length === 0) return null;
  const copy = cruiseCopy.cancellation;
  return (
    <section aria-labelledby="cancelacion-title">
      <SectionTitle id="cancelacion-title">{copy.title}</SectionTitle>
      <table className="mt-4 w-full overflow-hidden rounded-[18px] bg-white text-sm shadow-card">
        <thead className="border-b border-gray-200">
          <tr>
            <th scope="col" className="px-4 py-3 text-left text-xs font-bold uppercase">
              {copy.days}
            </th>
            <th scope="col" className="px-4 py-3 text-left text-xs font-bold uppercase">
              {copy.penalty}
            </th>
          </tr>
        </thead>
        <tbody>
          {tiers.map((tier) => (
            <tr key={tier.daysBeforeMin} className="border-b border-gray-200 last:border-0">
              <td className="px-4 py-3">{formatTierRange(tier)}</td>
              <td className="px-4 py-3 font-bold text-navy">{penaltyLabel(tier, formatUsd)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {includesFlights && <p className="mt-3 text-sm">{copy.flightNote}</p>}
    </section>
  );
}
