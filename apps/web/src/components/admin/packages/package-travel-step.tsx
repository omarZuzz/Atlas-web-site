'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AIRLINE_NAME_MAX,
  HOTEL_BOARD_BASIS_MAX,
  HOTEL_CITY_MAX,
  HOTEL_NAME_MAX,
  HOTEL_STAYS_MAX,
  TRANSFER_ROUTE_MAX,
  TRANSFERS_MAX,
  hotelNights,
  type FlightSegmentType,
  type PackageDetail,
} from '@atlas/shared';
import { AuthField } from '@/components/admin/auth/auth-field';
import { packageCopy } from '@/data/package-copy';
import { formatCalendarDate } from '@/lib/format';
import { SelectField } from './select-field';
import {
  emptyHotel,
  hasTravelErrors,
  preCruiseWarnings,
  sameTravel,
  toTravelDraft,
  toTravelRequest,
  validateTravel,
  type FlightDraft,
  type HotelRow,
  type TravelDraft,
} from './package-travel-state';
import {
  StepFooter,
  cardClass,
  iconButtonClass,
  secondaryButtonClass,
  useStepSave,
} from './use-step-save';

const copy = packageCopy.travel;
const timings = [
  { id: 'PRE_CRUISE', name: copy.timings.PRE_CRUISE },
  { id: 'POST_CRUISE', name: copy.timings.POST_CRUISE },
] as const;

/**
 * Paso 4 · Vuelos, hotel y traslados (HU-CRU-16 y HU-CRU-17, D-56). Todo se escribe a mano y es
 * informativo: el detalle completo va en el PDF del programa.
 */
export function PackageTravelStep({
  initial,
  onDirtyChange,
}: {
  initial: PackageDetail;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const [detail, setDetail] = useState(initial);
  const [saved, setSaved] = useState(() => toTravelDraft(initial));
  const [draft, setDraft] = useState(saved);
  const [touched, setTouched] = useState(false);
  const { saving, status, error, save, clearStatus } = useStepSave(detail.id);

  const dirty = !sameTravel(draft, saved);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  const errors = validateTravel(draft);
  const warnings = preCruiseWarnings(draft, detail.departures);
  const departureOptions = useMemo(
    () =>
      [...detail.departures]
        .sort((a, b) => a.departureDate.localeCompare(b.departureDate))
        .map((row) => ({ id: row.id, name: formatCalendarDate(row.departureDate) })),
    [detail.departures],
  );

  const change = (next: TravelDraft) => {
    clearStatus();
    setDraft(next);
  };
  const updateFlight = (type: FlightSegmentType, patch: Partial<FlightDraft>) =>
    change({
      ...draft,
      flights: { ...draft.flights, [type]: { ...draft.flights[type], ...patch } },
    });
  const updateHotel = (key: string, patch: Partial<HotelRow>) =>
    change({
      ...draft,
      hotels: draft.hotels.map((hotel) => (hotel.key === key ? { ...hotel, ...patch } : hotel)),
    });
  const updateTransfer = (index: number, value: string) =>
    change({
      ...draft,
      transfers: draft.transfers.map((route, i) => (i === index ? value : route)),
    });

  async function submit() {
    setTouched(true);
    if (hasTravelErrors(errors)) return;
    if (warnings.length > 0 && !window.confirm(copy.confirmPreCruise)) return;
    const next = await save('travel', toTravelRequest(draft, detail.updatedAt), copy.saved);
    if (!next) return;
    const nextDraft = toTravelDraft(next);
    setDetail(next);
    setSaved(nextDraft);
    setDraft(nextDraft);
    setTouched(false);
  }

  const issueList = (items: readonly string[]) =>
    items.length > 0 ? (
      <ul role="alert" className="list-disc pl-5 text-xs text-danger">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    ) : null;

  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby="flights-title" className={cardClass}>
        <h2 id="flights-title" className="text-lg font-bold text-navy">
          {copy.flightsTitle}
        </h2>
        <label className="flex items-start gap-2 text-sm text-navy">
          <input
            type="checkbox"
            checked={draft.includesFlights}
            onChange={(event) => change({ ...draft, includesFlights: event.target.checked })}
            className="mt-1"
          />
          <span>
            <span className="font-bold">{copy.includesFlights}</span>
            <span className="block text-xs text-gray-600">{copy.includesFlightsHint}</span>
          </span>
        </label>
        {draft.includesFlights
          ? (['OUTBOUND', 'RETURN'] as const).map((type) => {
              const flight = draft.flights[type];
              const issues = touched ? (errors.flights[type] ?? []) : [];
              return (
                <fieldset
                  key={type}
                  className="flex flex-col gap-3 rounded-card border border-bg-soft p-4"
                >
                  <legend className="px-1 font-bold text-navy">{copy.flightTypes[type]}</legend>
                  <AuthField
                    id={`flight-${type}-airline`}
                    label={copy.airline}
                    maxLength={AIRLINE_NAME_MAX}
                    value={flight.airlineName}
                    onChange={(event) => updateFlight(type, { airlineName: event.target.value })}
                  />
                  <div className="grid gap-3 sm:grid-cols-3">
                    <AuthField
                      id={`flight-${type}-date`}
                      label={copy.date}
                      type="date"
                      value={flight.date}
                      onChange={(event) => updateFlight(type, { date: event.target.value })}
                    />
                    <AuthField
                      id={`flight-${type}-time`}
                      label={copy.time}
                      type="time"
                      value={flight.time}
                      onChange={(event) => updateFlight(type, { time: event.target.value })}
                    />
                    <AuthField
                      id={`flight-${type}-arrival`}
                      label={copy.arrival}
                      type="time"
                      value={flight.arrivalTime}
                      onChange={(event) => updateFlight(type, { arrivalTime: event.target.value })}
                    />
                  </div>
                  {issueList(issues.map((issue) => copy.flightIssues[issue]))}
                </fieldset>
              );
            })
          : null}
      </section>

      <section aria-labelledby="hotels-title" className={cardClass}>
        <h2 id="hotels-title" className="text-lg font-bold text-navy">
          {copy.hotelsTitle}
        </h2>
        {draft.hotels.length === 0 ? (
          <p className="text-sm text-gray-600">{copy.hotelsEmpty}</p>
        ) : null}
        {draft.hotels.map((hotel, index) => {
          const n = index + 1;
          const issues = touched ? (errors.hotels[hotel.key] ?? []) : [];
          const nights = hotelNights(hotel.checkInDate, hotel.checkOutDate);
          return (
            <fieldset
              key={hotel.key}
              className="flex flex-col gap-3 rounded-card border border-bg-soft p-4"
            >
              <legend className="px-1 font-bold text-navy">{copy.hotel(n)}</legend>
              <div className="flex justify-end">
                <button
                  type="button"
                  aria-label={copy.removeHotel(n)}
                  onClick={() =>
                    change({
                      ...draft,
                      hotels: draft.hotels.filter((row) => row.key !== hotel.key),
                    })
                  }
                  className={iconButtonClass}
                >
                  ✕
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <AuthField
                  id={`hotel-${hotel.key}-name`}
                  label={copy.hotelName}
                  maxLength={HOTEL_NAME_MAX}
                  value={hotel.hotelName}
                  onChange={(event) => updateHotel(hotel.key, { hotelName: event.target.value })}
                />
                <AuthField
                  id={`hotel-${hotel.key}-city`}
                  label={copy.city}
                  maxLength={HOTEL_CITY_MAX}
                  value={hotel.city}
                  onChange={(event) => updateHotel(hotel.key, { city: event.target.value })}
                />
                <SelectField
                  id={`hotel-${hotel.key}-timing`}
                  label={copy.timing}
                  value={hotel.timing}
                  onChange={(event) =>
                    updateHotel(hotel.key, {
                      timing: event.target.value === 'POST_CRUISE' ? 'POST_CRUISE' : 'PRE_CRUISE',
                    })
                  }
                  options={timings}
                />
                <SelectField
                  id={`hotel-${hotel.key}-departure`}
                  label={copy.hotelDeparture}
                  value={hotel.departureId}
                  onChange={(event) => updateHotel(hotel.key, { departureId: event.target.value })}
                  placeholder={copy.allDepartures}
                  options={departureOptions}
                />
                <AuthField
                  id={`hotel-${hotel.key}-in`}
                  label={copy.checkIn}
                  type="date"
                  value={hotel.checkInDate}
                  onChange={(event) => updateHotel(hotel.key, { checkInDate: event.target.value })}
                />
                <AuthField
                  id={`hotel-${hotel.key}-out`}
                  label={copy.checkOut}
                  type="date"
                  value={hotel.checkOutDate}
                  onChange={(event) => updateHotel(hotel.key, { checkOutDate: event.target.value })}
                />
                <AuthField
                  id={`hotel-${hotel.key}-board`}
                  label={copy.boardBasis}
                  maxLength={HOTEL_BOARD_BASIS_MAX}
                  value={hotel.boardBasis}
                  onChange={(event) => updateHotel(hotel.key, { boardBasis: event.target.value })}
                />
              </div>
              {nights !== null ? (
                <p className="text-sm text-gray-600">{copy.nights(nights)}</p>
              ) : null}
              {warnings.includes(hotel.key) ? (
                <p className="rounded-[var(--radius-field)] bg-bg-soft px-3 py-2 text-sm text-navy">
                  {copy.preCruise}
                </p>
              ) : null}
              {issueList(issues.map((issue) => copy.hotelIssues[issue]))}
            </fieldset>
          );
        })}
        {touched && errors.tooManyHotels ? (
          <p role="alert" className="text-sm text-danger">
            {copy.tooManyHotels(HOTEL_STAYS_MAX)}
          </p>
        ) : null}
        <div>
          <button
            type="button"
            disabled={draft.hotels.length >= HOTEL_STAYS_MAX}
            onClick={() => change({ ...draft, hotels: [...draft.hotels, emptyHotel()] })}
            className={secondaryButtonClass}
          >
            {copy.addHotel}
          </button>
        </div>
      </section>

      <section aria-labelledby="transfers-title" className={cardClass}>
        <h2 id="transfers-title" className="text-lg font-bold text-navy">
          {copy.transfersTitle}
        </h2>
        {draft.transfers.length === 0 ? (
          <p className="text-sm text-gray-600">{copy.transfersEmpty}</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {draft.transfers.map((route, index) => (
              <li key={index} className="flex items-center gap-2">
                <AuthField
                  id={`transfer-${index}`}
                  label={copy.transfer(index + 1)}
                  placeholder={copy.transferPlaceholder}
                  maxLength={TRANSFER_ROUTE_MAX}
                  value={route}
                  onChange={(event) => updateTransfer(index, event.target.value)}
                  className="flex-1"
                />
                <button
                  type="button"
                  aria-label={copy.removeTransfer(index + 1)}
                  onClick={() =>
                    change({ ...draft, transfers: draft.transfers.filter((_, i) => i !== index) })
                  }
                  className={iconButtonClass}
                >
                  ✕
                </button>
              </li>
            ))}
          </ol>
        )}
        {touched && errors.transfers ? (
          <p role="alert" className="text-sm text-danger">
            {copy.transfersInvalid(TRANSFERS_MAX, TRANSFER_ROUTE_MAX)}
          </p>
        ) : null}
        <div>
          <button
            type="button"
            disabled={draft.transfers.length >= TRANSFERS_MAX}
            onClick={() => change({ ...draft, transfers: [...draft.transfers, ''] })}
            className={secondaryButtonClass}
          >
            {copy.addTransfer}
          </button>
        </div>
      </section>

      <StepFooter
        saving={saving}
        status={status}
        error={error}
        label={copy.save}
        savingLabel={packageCopy.saving}
        onSave={() => void submit()}
      />
    </div>
  );
}
