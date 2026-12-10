'use client';

import { useState } from 'react';
import {
  MANUAL_DEPARTURE_STATUSES,
  type CurrentExchangeRate,
  type DepartureImportRow,
  type PackageDetail,
} from '@atlas/shared';
import { Money } from '@/components/admin/money';
import { packageCopy } from '@/data/package-copy';
import { formatCalendarDate } from '@/lib/format';
import { DepartureImportPanel } from './departure-import-panel';
import {
  duplicateDeparture,
  firstDepartureToKeep,
  fromImport,
  newDeparture,
  withDepartureDate,
  type DepartureIssue,
  type DepartureRow,
  type DeparturesDraft,
  type DeparturesErrors,
} from './package-dates-state';
import { textAreaClass } from './select-field';

const copy = packageCopy.dates;
const cell = 'px-2 py-2 align-top';
const input = `${textAreaClass} w-full min-w-0 px-2 py-1.5 text-sm`;
const smallButton =
  'rounded-[var(--radius-field)] px-2 py-1 text-xs text-navy hover:bg-bg-soft disabled:opacity-40';

const label = (row: DepartureRow) =>
  row.departureDate ? formatCalendarDate(row.departureDate) : '';

/** HU-CRU-11 y HU-CRU-12: modalidad de fechas y tabla editable de salidas. */
export function DeparturesForm({
  detail,
  draft,
  onChange,
  errors,
  showErrors,
  rate,
}: {
  detail: PackageDetail;
  draft: DeparturesDraft;
  onChange: (draft: DeparturesDraft) => void;
  errors: DeparturesErrors;
  showErrors: boolean;
  rate: CurrentExchangeRate | null;
}) {
  const [importing, setImporting] = useState(false);
  const nights = detail.durationNights;
  const rows = draft.rows;
  const setRows = (next: DepartureRow[]) => onChange({ ...draft, rows: next });
  const update = (key: string, patch: Partial<DepartureRow>) =>
    setRows(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  const issues = (row: DepartureRow): DepartureIssue[] =>
    showErrors ? (errors.rows[row.key] ?? []) : [];
  const singleFull = draft.dateMode === 'SINGLE' && rows.length >= 1;

  /** HU-CRU-11 · criterio 2: avisa y pide confirmación antes de quitar salidas. */
  function chooseSingle() {
    if (rows.length <= 1) {
      onChange({ ...draft, dateMode: 'SINGLE', faresByDeparture: false });
      return;
    }
    const keep = firstDepartureToKeep(rows);
    if (!keep) return;
    if (!window.confirm(copy.toSingleConfirm(label(keep), rows.length - 1))) return;
    onChange({ dateMode: 'SINGLE', faresByDeparture: false, rows: [keep] });
  }

  function confirmImport(imported: DepartureImportRow[]) {
    const added = fromImport(imported, nights);
    const next = [...rows, ...added].sort((a, b) => a.departureDate.localeCompare(b.departureDate));
    onChange({ ...draft, dateMode: next.length > 1 ? 'MULTIPLE' : draft.dateMode, rows: next });
    setImporting(false);
  }

  const withoutPrice = rows.filter((row) => !row.hasFares && !row.priceFromUsd.trim()).length;
  const summary = showErrors
    ? rows.flatMap((row, index) =>
        (errors.rows[row.key] ?? []).map((issue) =>
          copy.rowErrorSummary(index + 1, copy.rowErrors[issue]),
        ),
      )
    : [];

  return (
    <div className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-bold text-navy">{copy.modeLegend}</legend>
        <label className="flex items-start gap-2 text-sm text-navy">
          <input
            type="radio"
            name="date-mode"
            checked={draft.dateMode === 'SINGLE'}
            onChange={chooseSingle}
            className="mt-1"
          />
          <span>
            <span className="font-bold">{copy.single}</span>
            <span className="block text-xs text-gray-600">{copy.singleHint}</span>
          </span>
        </label>
        <label className="flex items-start gap-2 text-sm text-navy">
          <input
            type="radio"
            name="date-mode"
            checked={draft.dateMode === 'MULTIPLE'}
            onChange={() => onChange({ ...draft, dateMode: 'MULTIPLE' })}
            className="mt-1"
          />
          <span>
            <span className="font-bold">{copy.multiple}</span>
            <span className="block text-xs text-gray-600">{copy.multipleHint}</span>
          </span>
        </label>
        {draft.dateMode === 'MULTIPLE' ? (
          <label className="ml-6 flex items-start gap-2 text-sm text-navy">
            <input
              type="checkbox"
              checked={draft.faresByDeparture}
              onChange={(event) => onChange({ ...draft, faresByDeparture: event.target.checked })}
              className="mt-1"
            />
            <span>
              <span className="font-bold">{copy.faresByDeparture}</span>
              <span className="block text-xs text-gray-600">{copy.faresByDepartureHint}</span>
            </span>
          </label>
        ) : null}
      </fieldset>

      <div className="flex flex-col gap-3">
        <h3 className="text-base font-bold text-navy">{copy.departuresTitle}</h3>
        <p className="text-sm text-gray-600">{copy.departuresHint}</p>
        {rows.length === 0 ? (
          <p className="text-sm text-gray-600">{copy.empty}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-600">
                <tr>
                  {Object.values(copy.columns).map((name) => (
                    <th key={name} scope="col" className={cell}>
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => {
                  const n = index + 1;
                  const rowIssues = issues(row);
                  const invalid = (...list: DepartureIssue[]) =>
                    list.some((issue) => rowIssues.includes(issue));
                  return (
                    <tr key={row.key} className="border-b border-gray-200/60 last:border-0">
                      <td className={cell}>
                        <input
                          type="date"
                          aria-label={copy.rowLabel(n, copy.columns.departure)}
                          aria-invalid={invalid('dateRequired', 'past', 'duplicate')}
                          value={row.departureDate}
                          onChange={(event) =>
                            setRows(
                              rows.map((item) =>
                                item.key === row.key
                                  ? withDepartureDate(item, event.target.value, nights)
                                  : item,
                              ),
                            )
                          }
                          className={input}
                        />
                      </td>
                      <td className={cell}>
                        <input
                          type="date"
                          aria-label={copy.rowLabel(n, copy.columns.return)}
                          aria-invalid={invalid('returnBefore')}
                          value={row.returnDate}
                          onChange={(event) => update(row.key, { returnDate: event.target.value })}
                          className={input}
                        />
                      </td>
                      <td className={cell}>
                        {row.hasFares ? (
                          <span className="flex flex-col text-xs text-gray-600">
                            {row.priceFromUsd ? <Money usd={row.priceFromUsd} rate={rate} /> : null}
                            {copy.computed}
                          </span>
                        ) : (
                          <>
                            <input
                              inputMode="decimal"
                              aria-label={copy.rowLabel(n, copy.columns.price)}
                              aria-invalid={invalid('price')}
                              value={row.priceFromUsd}
                              onChange={(event) =>
                                update(row.key, { priceFromUsd: event.target.value })
                              }
                              className={input}
                            />
                            {row.priceFromUsd && !invalid('price') ? (
                              <Money usd={row.priceFromUsd} rate={rate} />
                            ) : null}
                          </>
                        )}
                      </td>
                      <td className={cell}>
                        <input
                          inputMode="decimal"
                          aria-label={copy.rowLabel(n, copy.columns.taxes)}
                          aria-invalid={invalid('taxes')}
                          value={row.taxesUsd}
                          onChange={(event) => update(row.key, { taxesUsd: event.target.value })}
                          className={input}
                        />
                      </td>
                      <td className={cell}>
                        <input
                          inputMode="numeric"
                          aria-label={copy.rowLabel(n, copy.columns.capacity)}
                          aria-invalid={invalid('capacity')}
                          value={row.capacity}
                          onChange={(event) => update(row.key, { capacity: event.target.value })}
                          className={`${input} w-20`}
                        />
                      </td>
                      <td className={cell}>
                        {row.status === 'EXPIRED' ? (
                          <span className="text-gray-600">{copy.statuses.EXPIRED}</span>
                        ) : (
                          <select
                            aria-label={copy.rowLabel(n, copy.columns.status)}
                            value={row.status}
                            onChange={(event) =>
                              update(row.key, {
                                status: event.target.value as DepartureRow['status'],
                              })
                            }
                            className={input}
                          >
                            {MANUAL_DEPARTURE_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {copy.statuses[status]}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td className={cell}>
                        <input
                          type="date"
                          aria-label={copy.rowLabel(n, copy.columns.saleCloses)}
                          aria-invalid={invalid('saleCloses')}
                          value={row.saleClosesOn}
                          onChange={(event) =>
                            update(row.key, { saleClosesOn: event.target.value })
                          }
                          className={input}
                        />
                      </td>
                      <td className={`${cell} whitespace-nowrap`}>
                        <button
                          type="button"
                          className={smallButton}
                          disabled={draft.dateMode === 'SINGLE'}
                          onClick={() => {
                            const copyRow = duplicateDeparture(row, nights);
                            setRows([
                              ...rows.slice(0, index + 1),
                              copyRow,
                              ...rows.slice(index + 1),
                            ]);
                          }}
                          aria-label={copy.duplicate(label(row))}
                        >
                          +7
                        </button>
                        <button
                          type="button"
                          className={`${smallButton} text-danger`}
                          onClick={() => setRows(rows.filter((item) => item.key !== row.key))}
                          aria-label={copy.remove(label(row))}
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {showErrors && errors.single ? (
          <p role="alert" className="text-sm text-danger">
            {copy.singleError}
          </p>
        ) : null}
        {summary.length > 0 ? (
          <ul role="alert" className="list-disc pl-5 text-sm text-danger">
            {summary.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        ) : null}
        {withoutPrice > 0 ? (
          <p className="text-sm text-gray-600">{copy.noPriceWarning(withoutPrice)}</p>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={singleFull}
            onClick={() => setRows([...rows, newDeparture()])}
            className="rounded-[var(--radius-field)] border border-navy px-4 py-2 text-sm text-navy hover:bg-bg-soft disabled:opacity-50"
          >
            {copy.add}
          </button>
          {!importing ? (
            <button
              type="button"
              onClick={() => setImporting(true)}
              className="rounded-[var(--radius-field)] border border-navy px-4 py-2 text-sm text-navy hover:bg-bg-soft"
            >
              {copy.import.open}
            </button>
          ) : null}
        </div>
        {importing ? (
          <DepartureImportPanel
            packageNights={nights}
            packagePort={detail.departurePort.name}
            existingDates={rows.map((row) => row.departureDate)}
            isSingle={draft.dateMode === 'SINGLE'}
            onConfirm={confirmImport}
            onCancel={() => setImporting(false)}
          />
        ) : null}
      </div>
    </div>
  );
}
