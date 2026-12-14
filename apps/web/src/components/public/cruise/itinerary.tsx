'use client';

import type { PublicPackageDetail } from '@atlas/shared';
import Image from 'next/image';
import { useState } from 'react';
import { cruiseCopy } from '@/data/cruise-copy';
import { itineraryDate } from '@/lib/cruise-detail';
import { mediaUrl } from '@/lib/media-url';
import { PlusIcon } from '../public-icons';
import { SectionTitle } from './section-title';

type Day = PublicPackageDetail['itineraryDays'][number];

/**
 * "Tu experiencia día a día" (HU-CRU-15): acordeón con la fecha de cada día según la salida elegida;
 * los días de navegación van con guiones.
 */
export function Itinerary({ days, departureDate }: { days: Day[]; departureDate: string | null }) {
  const [open, setOpen] = useState<number | null>(days[0]?.dayNumber ?? null);
  const copy = cruiseCopy.itinerary;

  return (
    <section aria-labelledby="itinerario-title">
      <SectionTitle id="itinerario-title">{copy.title}</SectionTitle>
      <ol className="relative mt-4 flex flex-col gap-3 before:absolute before:bottom-4 before:left-[7px] before:top-4 before:w-px before:bg-gold/50">
        {days.map((day) => {
          const expanded = open === day.dayNumber;
          const place = day.dayType === 'AT_SEA' ? copy.atSea : (day.port?.name ?? copy.atSea);
          const panelId = `dia-${day.dayNumber}`;
          return (
            <li key={day.dayNumber} className="relative pl-7">
              <span
                aria-hidden
                className={`absolute left-0 top-[18px] size-[15px] rounded-full border-2 border-white ${expanded ? 'bg-gold' : 'bg-gold/40'}`}
              />
              <div
                className={`rounded-[12px] border bg-white ${expanded ? 'border-gold' : 'border-gold/60'}`}
              >
                <h3>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() => setOpen(expanded ? null : day.dayNumber)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-base font-bold text-navy"
                  >
                    <span className="optical-center">
                      {copy.day(day.dayNumber)} • {place}
                    </span>
                    <PlusIcon
                      className={`size-4 shrink-0 transition-transform ${expanded ? 'rotate-45' : ''}`}
                    />
                  </button>
                </h3>
                <div id={panelId} hidden={!expanded} className="px-4 pb-4 text-sm leading-6">
                  {departureDate && (
                    <p className="font-bold capitalize text-gray-600">
                      {itineraryDate(departureDate, day.dayNumber)}
                    </p>
                  )}
                  <p className="text-gray-600">
                    {copy.arrival}: {day.arrivalTime ?? copy.noTime} · {copy.departure}:{' '}
                    {day.departureTime ?? copy.noTime}
                  </p>
                  {day.description && <p className="mt-2 text-gray-600">{day.description}</p>}
                  {day.note && (
                    <p className="optical-center mt-3 inline-flex h-[27px] items-center rounded-pill border border-gold-bright px-3 text-xs text-gray-600">
                      {day.note}
                    </p>
                  )}
                  {day.image && (
                    <div className="relative mt-3 aspect-[16/9] overflow-hidden rounded-[12px]">
                      <Image
                        src={mediaUrl(day.image.url)}
                        alt={day.image.altText ?? ''}
                        fill
                        sizes="(min-width: 1024px) 560px, 100vw"
                        className="object-cover"
                      />
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-sm italic text-gray-600">{copy.note}</p>
    </section>
  );
}
