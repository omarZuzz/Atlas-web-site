'use client';

import { useEffect, useState } from 'react';
import {
  ApiRoutes,
  packageDetailSchema,
  toBusinessDate,
  type CurrentExchangeRate,
  type PackageDetail,
} from '@atlas/shared';
import { Money } from '@/components/admin/money';
import { packageCopy } from '@/data/package-copy';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient } from '@/lib/api-client';
import { formatCalendarDate } from '@/lib/format';
import { DeparturesForm } from './departures-form';
import { FaresForm } from './fares-form';
import {
  hasDepartureErrors,
  sameDepartures,
  sameFares,
  toDeparturesDraft,
  toDeparturesRequest,
  toFareRows,
  toFaresRequest,
  validateDepartures,
  validateFares,
} from './package-dates-state';

const copy = packageCopy.dates;
const cardClass = 'flex flex-col gap-4 rounded-card bg-white p-6 shadow-card';
const saveButton =
  'rounded-[var(--radius-field)] bg-navy px-5 py-2 text-sm font-bold text-white hover:bg-navy-light disabled:cursor-wait disabled:opacity-60';

type Section = 'departures' | 'fares';

/**
 * Paso 2 · Salidas y tarifas. Cada tabla guarda con su endpoint; las dos comparten el `updatedAt`
 * del paquete, que se renueva tras cada guardado (RNF-CRU-15).
 */
export function PackageDatesStep({
  initial,
  rate,
  onDirtyChange,
}: {
  initial: PackageDetail;
  rate: CurrentExchangeRate | null;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const [detail, setDetail] = useState(initial);
  const [departures, setDepartures] = useState(() => toDeparturesDraft(initial));
  const [fares, setFares] = useState(() => toFareRows(initial));
  const [touched, setTouched] = useState<Record<Section, boolean>>({
    departures: false,
    fares: false,
  });
  const [saving, setSaving] = useState<Section | null>(null);
  const [status, setStatus] = useState<Record<Section, string | null>>({
    departures: null,
    fares: null,
  });
  const [error, setError] = useState<Record<Section, string | null>>({
    departures: null,
    fares: null,
  });

  const departuresDirty = !sameDepartures(departures, toDeparturesDraft(detail));
  const faresDirty = !sameFares(fares, toFareRows(detail));
  useEffect(
    () => onDirtyChange(departuresDirty || faresDirty),
    [departuresDirty, faresDirty, onDirtyChange],
  );

  const departureErrors = validateDepartures(
    departures,
    detail.departures,
    toBusinessDate(new Date()),
  );
  const fareErrors = validateFares(fares, detail.faresByDeparture);

  function applySaved(next: PackageDetail, section: Section) {
    setDetail(next);
    // Lo no guardado de la otra tabla se conserva.
    if (section === 'departures') {
      setDepartures(toDeparturesDraft(next));
      if (!faresDirty) setFares(toFareRows(next));
    } else {
      setFares(toFareRows(next));
      if (!departuresDirty) setDepartures(toDeparturesDraft(next));
    }
    setTouched((value) => ({ ...value, [section]: false }));
  }

  async function save(section: Section) {
    setTouched((value) => ({ ...value, [section]: true }));
    setStatus((value) => ({ ...value, [section]: null }));
    const invalid =
      section === 'departures'
        ? hasDepartureErrors(departureErrors)
        : Object.keys(fareErrors).length > 0;
    if (invalid) return;
    setSaving(section);
    setError((value) => ({ ...value, [section]: null }));
    try {
      const next = await apiClient.put(`${ApiRoutes.adminPackages}/${detail.id}/${section}`, {
        schema: packageDetailSchema,
        json:
          section === 'departures'
            ? toDeparturesRequest(departures, detail.updatedAt)
            : toFaresRequest(fares, detail.updatedAt),
      });
      applySaved(next, section);
      setStatus((value) => ({
        ...value,
        [section]: section === 'departures' ? copy.saved : copy.fares.saved,
      }));
    } catch (caught) {
      setError((value) => ({ ...value, [section]: adminActionError(caught) }));
    } finally {
      setSaving(null);
    }
  }

  const footer = (section: Section, label: string) => (
    <>
      {error[section] ? (
        <p
          role="alert"
          className="rounded-[var(--radius-field)] bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {error[section]}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={saving !== null}
          aria-busy={saving === section}
          onClick={() => void save(section)}
          className={saveButton}
        >
          {saving === section ? packageCopy.saving : label}
        </button>
        <p role="status" className="text-sm text-gray-600">
          {status[section]}
        </p>
      </div>
    </>
  );

  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby="dates-title" className={cardClass}>
        <h2 id="dates-title" className="text-lg font-bold text-navy">
          {copy.modeTitle}
        </h2>
        <DeparturesForm
          detail={detail}
          draft={departures}
          onChange={(draft) => {
            setStatus((value) => ({ ...value, departures: null }));
            setDepartures(draft);
          }}
          errors={departureErrors}
          showErrors={touched.departures}
          rate={rate}
        />
        <div className="rounded-card bg-bg-soft p-4 text-sm text-navy">
          <p className="font-bold">{copy.minPrice}</p>
          {detail.minPriceUsd ? (
            <Money usd={detail.minPriceUsd} rate={rate} />
          ) : (
            <p className="text-gray-600">{copy.noMinPrice}</p>
          )}
          {detail.nextDepartureDate ? (
            <p className="mt-1 text-gray-600">
              {copy.nextDeparture(formatCalendarDate(detail.nextDepartureDate))}
            </p>
          ) : null}
        </div>
        {footer('departures', copy.save)}
      </section>

      <section aria-labelledby="fares-title" className={cardClass}>
        <h2 id="fares-title" className="text-lg font-bold text-navy">
          {copy.fares.title}
        </h2>
        {departuresDirty ? <p className="text-sm text-navy">{copy.fares.needsDepartures}</p> : null}
        <FaresForm
          detail={detail}
          rows={fares}
          onChange={(rows) => {
            setStatus((value) => ({ ...value, fares: null }));
            setFares(rows);
          }}
          errors={fareErrors}
          showErrors={touched.fares}
          faresByDeparture={detail.faresByDeparture}
          rate={rate}
        />
        {footer('fares', copy.fares.save)}
      </section>
    </div>
  );
}
