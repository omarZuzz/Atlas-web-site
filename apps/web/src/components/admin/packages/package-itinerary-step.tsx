'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ITINERARY_DAYS_MAX,
  ITINERARY_DESCRIPTION_MAX,
  ITINERARY_NOTE_MAX,
  itineraryDates,
  type PackageDetail,
} from '@atlas/shared';
import { AuthField } from '@/components/admin/auth/auth-field';
import { moveItem } from '@/components/admin/catalog/sortable-state';
import { MediaPicker } from '@/components/admin/media/media-picker';
import { PortPicker } from '@/components/admin/ports/port-picker';
import { packageCopy } from '@/data/package-copy';
import { formatCalendarDate } from '@/lib/format';
import { SelectField, textAreaClass } from './select-field';
import {
  appendDay,
  generateItinerary,
  hasItineraryErrors,
  sameItinerary,
  toItineraryRequest,
  toItineraryRows,
  validateItinerary,
  withDayType,
  type ItineraryRow,
} from './package-travel-state';
import {
  StepFooter,
  cardClass,
  iconButtonClass,
  secondaryButtonClass,
  useStepSave,
} from './use-step-save';

const copy = packageCopy.itinerary;
const dayTypes = [
  { id: 'PORT', name: copy.types.PORT },
  { id: 'AT_SEA', name: copy.types.AT_SEA },
] as const;

/**
 * Paso 3 · Itinerario (HU-CRU-15, D-57). Los días se generan desde un rango de fechas, se ordenan
 * por arrastre o con ↑/↓ y, al guardar, fijan la duración salvo que sea manual.
 */
export function PackageItineraryStep({
  initial,
  canCreatePort,
  onDirtyChange,
}: {
  initial: PackageDetail;
  canCreatePort: boolean;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const [detail, setDetail] = useState(initial);
  const [saved, setSaved] = useState(() => toItineraryRows(initial));
  const [rows, setRows] = useState(saved);
  const [touched, setTouched] = useState(false);
  const [dragging, setDragging] = useState<number | null>(null);
  const departures = useMemo(
    () => [...detail.departures].sort((a, b) => a.departureDate.localeCompare(b.departureDate)),
    [detail.departures],
  );
  const [departureId, setDepartureId] = useState(departures[0]?.id ?? '');
  const first = departures[0];
  const [start, setStart] = useState(first?.departureDate ?? '');
  const [end, setEnd] = useState(first?.returnDate ?? '');
  const [rangeError, setRangeError] = useState(false);
  const { saving, status, error, save, clearStatus } = useStepSave(detail.id);

  const dirty = !sameItinerary(rows, saved);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  const errors = validateItinerary(rows);
  const selected = departures.find((row) => row.id === departureId);
  const dates = selected ? itineraryDates(selected.departureDate, rows.length) : [];

  const change = (next: ItineraryRow[]) => {
    clearStatus();
    setRows(next);
  };
  const update = (key: string, patch: Partial<ItineraryRow>) =>
    change(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  function generate() {
    const result = generateItinerary(rows, start, end, detail.departurePort);
    setRangeError(result === null);
    if (!result) return;
    if (result.removed > 0 && !window.confirm(copy.confirmRemove(result.removed))) return;
    change(result.rows);
  }

  async function submit() {
    setTouched(true);
    if (hasItineraryErrors(errors)) return;
    const next = await save('itinerary', toItineraryRequest(rows, detail.updatedAt), copy.saved);
    if (!next) return;
    const nextRows = toItineraryRows(next);
    setDetail(next);
    setSaved(nextRows);
    setRows(nextRows);
    setTouched(false);
  }

  return (
    <section aria-labelledby="itinerary-title" className={cardClass}>
      <h2 id="itinerary-title" className="text-lg font-bold text-navy">
        {copy.title}
      </h2>
      <p className="text-sm text-gray-600">{copy.intro}</p>

      <div className="flex flex-wrap items-end gap-3">
        <AuthField
          id="itinerary-start"
          label={copy.start}
          type="date"
          value={start}
          onChange={(event) => setStart(event.target.value)}
        />
        <AuthField
          id="itinerary-end"
          label={copy.end}
          type="date"
          value={end}
          onChange={(event) => setEnd(event.target.value)}
        />
        <button type="button" onClick={generate} className={secondaryButtonClass}>
          {copy.generate}
        </button>
      </div>
      {rangeError ? (
        <p role="alert" className="-mt-2 px-1 text-xs text-danger">
          {copy.rangeInvalid(ITINERARY_DAYS_MAX)}
        </p>
      ) : null}

      {departures.length > 0 ? (
        <div className="max-w-xs">
          <SelectField
            id="itinerary-departure"
            label={copy.datesFrom}
            value={departureId}
            onChange={(event) => setDepartureId(event.target.value)}
            placeholder={copy.noDates}
            options={departures.map((row) => ({
              id: row.id,
              name: formatCalendarDate(row.departureDate),
            }))}
          />
        </div>
      ) : null}

      {rows.length === 0 ? (
        <p className="rounded-card bg-bg-soft p-4 text-sm text-gray-600">{copy.empty}</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {rows.map((row, index) => {
            const n = index + 1;
            const date = dates[index];
            const issues = touched ? (errors.rows[row.key] ?? []) : [];
            const port = row.dayType === 'PORT';
            return (
              <li
                key={row.key}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => {
                  if (dragging !== null) change(moveItem(rows, dragging, index));
                  setDragging(null);
                }}
                className={[
                  'flex flex-col gap-3 rounded-card border border-bg-soft p-4',
                  dragging === index ? 'opacity-50' : '',
                ].join(' ')}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    draggable
                    onDragStart={() => setDragging(index)}
                    onDragEnd={() => setDragging(null)}
                    aria-hidden="true"
                    className="cursor-grab text-gray-400"
                  >
                    ⠿
                  </span>
                  <h3 className="flex-1 font-bold text-navy">
                    {copy.dayLabel(
                      n,
                      date ? formatCalendarDate(date.date) : null,
                      date ? (copy.weekdays[date.weekday] ?? null) : null,
                    )}
                  </h3>
                  <button
                    type="button"
                    aria-label={copy.up(n)}
                    disabled={index === 0}
                    onClick={() => change(moveItem(rows, index, index - 1))}
                    className={iconButtonClass}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={copy.down(n)}
                    disabled={index === rows.length - 1}
                    onClick={() => change(moveItem(rows, index, index + 1))}
                    className={iconButtonClass}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    aria-label={copy.remove(n)}
                    onClick={() => change(rows.filter((item) => item.key !== row.key))}
                    className={iconButtonClass}
                  >
                    ✕
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
                  <SelectField
                    id={`day-${row.key}-type`}
                    label={copy.type}
                    value={row.dayType}
                    onChange={(event) =>
                      change(
                        rows.map((item) =>
                          item.key === row.key
                            ? withDayType(item, event.target.value === 'PORT' ? 'PORT' : 'AT_SEA')
                            : item,
                        ),
                      )
                    }
                    options={dayTypes}
                  />
                  {port ? (
                    <PortPicker
                      label={copy.port}
                      value={row.port}
                      onChange={(value) => update(row.key, { port: value })}
                      canCreate={canCreatePort}
                    />
                  ) : null}
                </div>
                {port ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <AuthField
                      id={`day-${row.key}-arrival`}
                      label={copy.arrival}
                      type="time"
                      value={row.arrivalTime}
                      disabled={index === 0}
                      onChange={(event) => update(row.key, { arrivalTime: event.target.value })}
                    />
                    <AuthField
                      id={`day-${row.key}-departure`}
                      label={copy.departure}
                      type="time"
                      value={row.departureTime}
                      disabled={index === rows.length - 1 && rows.length > 1}
                      onChange={(event) => update(row.key, { departureTime: event.target.value })}
                    />
                  </div>
                ) : null}
                <AuthField
                  id={`day-${row.key}-note`}
                  label={copy.note}
                  maxLength={ITINERARY_NOTE_MAX}
                  value={row.note}
                  onChange={(event) => update(row.key, { note: event.target.value })}
                />
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor={`day-${row.key}-description`}
                    className="text-[11px] font-bold text-navy-light"
                  >
                    {copy.description}
                  </label>
                  <textarea
                    id={`day-${row.key}-description`}
                    rows={2}
                    maxLength={ITINERARY_DESCRIPTION_MAX}
                    value={row.descriptionOverride}
                    onChange={(event) =>
                      update(row.key, { descriptionOverride: event.target.value })
                    }
                    className={textAreaClass}
                  />
                  <p className="px-1 text-xs text-gray-600">{copy.descriptionHint}</p>
                </div>
                {port ? (
                  <MediaPicker
                    profile="photo"
                    label={copy.image(n)}
                    value={row.image}
                    onChange={(image) => update(row.key, { image })}
                  />
                ) : null}
                {issues.length > 0 ? (
                  <ul role="alert" className="list-disc pl-5 text-xs text-danger">
                    {issues.map((issue) => (
                      <li key={issue}>{copy.issues[issue]}</li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ol>
      )}

      <div>
        <button
          type="button"
          disabled={rows.length >= ITINERARY_DAYS_MAX}
          onClick={() => change(appendDay(rows, detail.departurePort))}
          className={secondaryButtonClass}
        >
          {copy.add}
        </button>
      </div>

      {touched && errors.tooMany ? (
        <p role="alert" className="text-sm text-danger">
          {copy.tooMany(ITINERARY_DAYS_MAX)}
        </p>
      ) : null}
      <p className="text-sm text-navy">
        {detail.durationIsManual ? copy.durationManual : copy.duration(rows.length)}
      </p>
      <StepFooter
        saving={saving}
        status={status}
        error={error}
        label={copy.save}
        savingLabel={packageCopy.saving}
        onSave={() => void submit()}
      />
    </section>
  );
}
