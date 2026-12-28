'use client';

import type { PublicPackageDetail } from '@atlas/shared';
import Image from 'next/image';
import { useRef, useState, type KeyboardEvent } from 'react';
import { cruiseCopy } from '@/data/cruise-copy';
import { groupItineraryDays, itineraryDate, type ItineraryStop } from '@/lib/cruise-detail';
import { mediaUrl } from '@/lib/media-url';
import { SectionTitle } from './section-title';

type Day = PublicPackageDetail['itineraryDays'][number];

const copy = cruiseCopy.itinerary;

const placeOf = (day: Day) =>
  day.dayType === 'AT_SEA' ? copy.atSea : (day.port?.name ?? copy.atSea);

/**
 * "Tu experiencia día a día" (HU-CRU-15): pestañas horizontales por día (los días seguidos en el
 * mismo lugar van juntos, "Día 05 - 06") con la foto a un lado y el detalle al otro. En el celular
 * las pestañas se deslizan y la foto queda arriba. Las fechas salen de la salida elegida.
 */
export function Itinerary({ days, departureDate }: { days: Day[]; departureDate: string | null }) {
  const stops = groupItineraryDays(days);
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  if (stops.length === 0) return null;

  const current = stops[Math.min(active, stops.length - 1)] as ItineraryStop;

  const select = (index: number) => {
    setActive(index);
    const tab = tabs.current[index];
    tab?.focus();
    tab?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  };

  // Patrón de pestañas de WAI-ARIA: flechas, Inicio y Fin mueven la selección.
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = stops.length - 1;
    const next =
      event.key === 'ArrowRight'
        ? (index + 1) % stops.length
        : event.key === 'ArrowLeft'
          ? (index - 1 + stops.length) % stops.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    select(next);
  };

  return (
    <section aria-labelledby="itinerario-title">
      <SectionTitle id="itinerario-title">{copy.title}</SectionTitle>

      <div className="-mx-4 mt-4 overflow-x-auto px-4 pb-2 [scrollbar-width:thin] md:mx-0 md:px-0">
        <div role="tablist" aria-label={copy.tabsLabel} className="mx-auto flex w-max snap-x gap-2">
          {stops.map((stop, index) => {
            const selected = index === active;
            return (
              <button
                key={stop.firstDay}
                ref={(element) => {
                  tabs.current[index] = element;
                }}
                type="button"
                role="tab"
                id={`dia-tab-${stop.firstDay}`}
                aria-selected={selected}
                aria-controls="itinerario-panel"
                tabIndex={selected ? 0 : -1}
                onClick={() => select(index)}
                onKeyDown={(event) => onKeyDown(event, index)}
                className={`flex snap-start flex-col items-center rounded-pill px-5 py-2 text-center transition-colors ${
                  selected ? 'bg-navy text-white' : 'text-navy hover:bg-navy-50'
                }`}
              >
                <span className="text-sm font-bold whitespace-nowrap">
                  {copy.days(stop.firstDay, stop.lastDay)}
                </span>
                <span
                  className={`max-w-[9rem] truncate text-xs ${selected ? 'text-white/80' : 'text-gray-600'}`}
                >
                  {placeOf(stop.days[0] as Day)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <StopPanel stop={current} departureDate={departureDate} />

      <p className="mt-4 text-sm italic text-gray-600">{copy.note}</p>
    </section>
  );
}

function StopPanel({ stop, departureDate }: { stop: ItineraryStop; departureDate: string | null }) {
  const first = stop.days[0] as Day;
  const last = stop.days.at(-1) as Day;
  const image = stop.days.find((day) => day.image)?.image ?? null;
  const descriptions = [...new Set(stop.days.map((day) => day.description).filter(Boolean))];
  const notes = [...new Set(stop.days.map((day) => day.note).filter(Boolean))];
  const isPort = first.dayType !== 'AT_SEA';
  const dates =
    departureDate &&
    (stop.firstDay === stop.lastDay
      ? itineraryDate(departureDate, stop.firstDay)
      : `${itineraryDate(departureDate, stop.firstDay)} – ${itineraryDate(departureDate, stop.lastDay)}`);

  return (
    <div
      role="tabpanel"
      id="itinerario-panel"
      aria-labelledby={`dia-tab-${stop.firstDay}`}
      tabIndex={0}
      className={`mt-6 grid items-center gap-6 md:gap-10 ${image ? 'md:grid-cols-2' : ''}`}
    >
      {image && (
        <div className="relative aspect-[16/10] overflow-hidden rounded-card bg-bg-soft">
          <Image
            key={image.url}
            src={mediaUrl(image.url)}
            alt={image.altText ?? ''}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
      )}
      <div>
        <p className="optical-center inline-flex h-8 items-center rounded-tile bg-navy-50 px-3 text-sm font-bold text-navy">
          {copy.days(stop.firstDay, stop.lastDay)}
        </p>
        <h3 className="mt-3 text-2xl font-bold text-navy md:text-3xl">{placeOf(first)}</h3>
        {dates && <p className="mt-1 text-sm font-bold capitalize text-gray-600">{dates}</p>}
        {isPort && (
          <p className="mt-1 text-sm text-gray-600">
            {copy.arrival}: {first.arrivalTime ?? copy.noTime} · {copy.departure}:{' '}
            {last.departureTime ?? copy.noTime}
          </p>
        )}
        {descriptions.map((text) => (
          <p key={text} className="mt-4 text-base leading-7 text-gray-600">
            {text}
          </p>
        ))}
        {notes.map((note) => (
          <p
            key={note}
            className="optical-center mt-4 mr-2 inline-flex h-[27px] items-center rounded-pill border border-gold-bright px-3 text-xs text-gray-600"
          >
            {note}
          </p>
        ))}
        <span aria-hidden className="mt-6 block h-1 w-24 rounded-pill bg-gold/60" />
      </div>
    </div>
  );
}
