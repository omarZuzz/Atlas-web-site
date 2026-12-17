'use client';

import type { PublicPackageDetail } from '@atlas/shared';
import { cruiseCopy } from '@/data/cruise-copy';
import { formatShortDate } from '@/lib/cruise-detail';
import { CurrencyToggle } from '../currency/currency-toggle';
import { PublicPrice } from '../currency/public-price';
import { PlusIcon } from '../public-icons';
import { SectionTitle } from './section-title';

type Departure = PublicPackageDetail['departures'][number];

/**
 * "Cotización en tiempo real": las salidas a la venta con su precio "desde". Elegir una cambia las
 * tarifas, el hotel y las fechas del itinerario; "Reservar" abre la pre-reserva (D-93).
 */
export function Departures({
  departures,
  selectedId,
  onSelect,
  onBook,
}: {
  departures: Departure[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onBook: (id: string) => void;
}) {
  const copy = cruiseCopy.quote;
  return (
    <section aria-labelledby="cotizacion-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTitle id="cotizacion-title">{copy.title}</SectionTitle>
        <CurrencyToggle />
      </div>
      <ul aria-label={copy.departuresLabel} className="mt-5 flex flex-col gap-3">
        {departures.map((departure) => {
          const selected = departure.id === selectedId;
          const date = formatShortDate(departure.departureDate);
          return (
            <li
              key={departure.id}
              className={`grid gap-4 rounded-[18px] border bg-white p-4 sm:grid-cols-[1fr_auto_auto] sm:items-center ${selected ? 'border-gold shadow-card' : 'border-gray-200'}`}
            >
              <button
                type="button"
                aria-pressed={selected}
                aria-label={copy.select(date)}
                onClick={() => onSelect(departure.id)}
                className="text-left"
              >
                <span className="block text-sm font-bold text-navy">{copy.departure}</span>
                <span className="optical-center block text-base text-gray-600">
                  {copy.range(date, formatShortDate(departure.returnDate))}
                </span>
                {selected && (
                  <span className="mt-1 block text-xs font-bold uppercase text-gold-deep">
                    {copy.selected}
                  </span>
                )}
              </button>
              <p className="flex flex-col leading-tight">
                <small className="text-[11px] font-light text-gray-400">{copy.from}</small>
                <strong className="optical-center text-lg font-black text-navy">
                  {departure.priceFromUsd ? (
                    <PublicPrice usd={departure.priceFromUsd} />
                  ) : (
                    copy.noPrice
                  )}
                </strong>
                <small className="text-[11px] font-light text-gray-400">
                  {copy.perPerson}
                  {departure.taxesUsd && Number(departure.taxesUsd) > 0 && (
                    <>
                      {' · '}
                      {copy.taxes} <PublicPrice usd={departure.taxesUsd} />
                    </>
                  )}
                </small>
              </p>
              <button
                type="button"
                onClick={() => onBook(departure.id)}
                aria-haspopup="dialog"
                aria-label={copy.bookLabel(date)}
                className="inline-flex h-[37px] items-center justify-center gap-1.5 rounded-pill bg-navy px-5 text-sm font-black text-white transition hover:brightness-110"
              >
                <span className="optical-center">{copy.book}</span>
                <PlusIcon className="size-3" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
