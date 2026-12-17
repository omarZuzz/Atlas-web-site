'use client';

import type { CurrentExchangeRate, PublicPackageDetail } from '@atlas/shared';
import { useState } from 'react';
import { cruiseCopy } from '@/data/cruise-copy';
import {
  defaultDeparture,
  faresFor,
  formatShortDate,
  galleryImages,
  staysFor,
} from '@/lib/cruise-detail';
import { mediaUrl } from '@/lib/media-url';
import { CurrencyProvider } from '../currency/currency-provider';
import { CurrencyNote } from '../currency/public-price';
import {
  Brochure,
  Cancellation,
  Conditions,
  Extras,
  Inclusions,
  Overview,
  ShipCard,
  Travel,
} from './cruise-sections';
import { BookingRequestDialog } from './booking-request-dialog';
import { Departures } from './departures';
import { FaresTable } from './fares-table';
import { Gallery } from './gallery';
import { Highlights } from './highlights';
import { Itinerary } from './itinerary';

/**
 * Cuerpo de la ficha (D-82). La salida elegida cambia a la vez las fechas del itinerario, las
 * tarifas por cabina y el hotel; USD y CLP cambian todos los montos sin recargar (HU-CRU-14).
 */
export function CruiseDetail({
  detail,
  rate,
}: {
  detail: PublicPackageDetail;
  rate: CurrentExchangeRate | null;
}) {
  const [selectedId, setSelectedId] = useState(defaultDeparture(detail.departures)?.id ?? null);
  const selected = detail.departures.find((d) => d.id === selectedId) ?? null;
  const [bookingId, setBookingId] = useState<string | null>(null);
  const booking = detail.departures.find((d) => d.id === bookingId) ?? null;
  const fares = faresFor(detail, selectedId);
  const stays = staysFor(detail.hotelStays, selectedId);
  const images = galleryImages(detail);

  return (
    <CurrencyProvider rate={rate}>
      <div className="site-container grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16">
        <div className="flex flex-col gap-10">
          <Overview detail={detail} />
          {detail.routeMap && (
            <picture>
              {detail.routeMapMobile && (
                <source media="(max-width: 599px)" srcSet={mediaUrl(detail.routeMapMobile.url)} />
              )}
              {/* <picture> con versión móvil del mapa (HU-CRU-18 · criterio 2). */}
              <img
                src={mediaUrl(detail.routeMap.url)}
                alt={cruiseCopy.itinerary.routeMap}
                className="w-full rounded-[23px]"
                loading="lazy"
              />
            </picture>
          )}
        </div>
        <div>
          <Gallery images={images} />
          <ShipCard ship={detail.ship} cruiseLine={detail.cruiseLine} />
        </div>
      </div>

      {/* A todo el ancho: pestañas horizontales por día (no deja huecos junto a la galería). */}
      <div className="site-container pb-14">
        <Itinerary days={detail.itineraryDays} departureDate={selected?.departureDate ?? null} />
      </div>

      <div className="bg-bg-soft py-14">
        <div className="site-container">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
            <div className="flex flex-col gap-10">
              {detail.brochureUrl && <Brochure url={detail.brochureUrl} />}
              <Travel detail={detail} stays={stays} />
            </div>
            <Departures
              departures={detail.departures}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onBook={(id) => {
                setSelectedId(id);
                setBookingId(id);
              }}
            />
          </div>
          <FaresTable
            fares={fares}
            detail={detail}
            caption={cruiseCopy.fares.caption(
              selected ? formatShortDate(selected.departureDate) : '',
            )}
          />
          <CurrencyNote className="mt-4 text-sm" />
        </div>
      </div>

      <div className="site-container flex flex-col gap-14 py-14">
        <Inclusions detail={detail} />
        <Highlights cards={detail.highlights} />
        <Extras extras={detail.extras} />
        <div className="grid gap-12 lg:grid-cols-2">
          {detail.conditionsBody && <Conditions text={detail.conditionsBody} />}
          <Cancellation tiers={detail.cancellationTiers} includesFlights={detail.includesFlights} />
        </div>
      </div>
      <BookingRequestDialog
        detail={detail}
        departure={booking}
        onClose={() => setBookingId(null)}
      />
    </CurrencyProvider>
  );
}
