'use client';

import {
  FARE_OCCUPANCY,
  FARE_VARIANT_NAME_MAX,
  type CurrentExchangeRate,
  type PackageDetail,
} from '@atlas/shared';
import { MediaThumb } from '@/components/admin/catalog/media-thumb';
import { Money } from '@/components/admin/money';
import { packageCopy } from '@/data/package-copy';
import { formatCalendarDate } from '@/lib/format';
import { fareTotals, newFare, type FareIssue, type FareRow } from './package-dates-state';
import { textAreaClass } from './select-field';

const copy = packageCopy.dates.fares;
const cell = 'px-2 py-2 align-top';
const input = `${textAreaClass} w-full min-w-0 px-2 py-1.5 text-sm`;
const OCCUPANCIES = Array.from(
  { length: FARE_OCCUPANCY.max - FARE_OCCUPANCY.min + 1 },
  (_, index) => FARE_OCCUPANCY.min + index,
);

/**
 * HU-CRU-13 · Tarifas por cabina. Los totales se calculan en vivo en centavos; al guardar se
 * muestran los que calculó la base. Cada monto con su CLP en gris (HU-CRU-41).
 */
export function FaresForm({
  detail,
  rows,
  onChange,
  errors,
  showErrors,
  faresByDeparture,
  rate,
}: {
  detail: PackageDetail;
  rows: FareRow[];
  onChange: (rows: FareRow[]) => void;
  errors: Record<string, FareIssue[]>;
  showErrors: boolean;
  faresByDeparture: boolean;
  rate: CurrentExchangeRate | null;
}) {
  const categories = new Map(detail.cabinCategories.map((row) => [row.id, row]));
  const usedCategories = new Set(rows.map((row) => row.cabinCategoryId));
  // Criterio 3 y D-36: solo activas del barco; una inactiva solo si una tarifa ya la usa.
  const categoryOptions = detail.cabinCategories.filter(
    (row) => row.isActive || usedCategories.has(row.id),
  );
  const update = (key: string, patch: Partial<FareRow>) =>
    onChange(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  const issuesOf = (row: FareRow) => (showErrors ? (errors[row.key] ?? []) : []);
  const summary = showErrors
    ? rows.flatMap((row, index) =>
        (errors[row.key] ?? []).map((issue) =>
          packageCopy.dates.rowErrorSummary(index + 1, copy.rowErrors[issue]),
        ),
      )
    : [];
  const variantListId = `fare-variants-${detail.id}`;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-gray-600">{copy.hint}</p>
      <datalist id={variantListId}>
        {detail.fareVariants.map((variant) => (
          <option key={variant.id} value={variant.name} />
        ))}
      </datalist>
      {rows.length === 0 ? (
        <p className="text-sm text-gray-600">{copy.empty}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1180px] text-left text-sm">
            <thead className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-600">
              <tr>
                {Object.values(copy.columns).map((name) => (
                  <th key={name} scope="col" className={cell}>
                    {name}
                  </th>
                ))}
                <th scope="col" className={cell}>
                  <span className="sr-only">{packageCopy.dates.columns.actions}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const n = index + 1;
                const issues = issuesOf(row);
                const invalid = (issue: FareIssue) => issues.includes(issue);
                const field = (name: string) => packageCopy.dates.rowLabel(n, name);
                const category = categories.get(row.cabinCategoryId);
                const totals = fareTotals(row);
                const size = category ? copy.size(category.sizeMinM2, category.sizeMaxM2) : null;
                return (
                  <tr key={row.key} className="border-b border-gray-200/60 last:border-0">
                    <td className={`${cell} min-w-48`}>
                      <select
                        aria-label={field(copy.columns.category)}
                        aria-invalid={invalid('category') || invalid('duplicate')}
                        value={row.cabinCategoryId}
                        onChange={(event) =>
                          update(row.key, { cabinCategoryId: event.target.value })
                        }
                        className={input}
                      >
                        <option value="">{copy.categoryPlaceholder}</option>
                        {categoryOptions.map((option) => (
                          <option key={option.id} value={option.id}>
                            {option.isActive ? option.name : copy.inactiveCategory(option.name)}
                          </option>
                        ))}
                      </select>
                      {category ? (
                        <div className="mt-1 flex gap-2 text-xs text-gray-600">
                          {category.photo ? (
                            <MediaThumb media={category.photo} alt={copy.photoAlt(category.name)} />
                          ) : null}
                          <span>
                            {category.description}
                            {size ? <span className="block">{size}</span> : null}
                          </span>
                        </div>
                      ) : null}
                    </td>
                    <td className={cell}>
                      <input
                        list={variantListId}
                        aria-label={field(copy.columns.variant)}
                        placeholder={copy.variantPlaceholder}
                        maxLength={FARE_VARIANT_NAME_MAX}
                        value={row.variantName}
                        onChange={(event) => update(row.key, { variantName: event.target.value })}
                        className={input}
                      />
                    </td>
                    <td className={cell}>
                      <select
                        aria-label={field(copy.columns.departure)}
                        aria-invalid={invalid('departure')}
                        value={row.departureId}
                        onChange={(event) => update(row.key, { departureId: event.target.value })}
                        className={input}
                      >
                        <option value="">{copy.allDepartures}</option>
                        {detail.departures.map((departure) => (
                          <option key={departure.id} value={departure.id}>
                            {formatCalendarDate(departure.departureDate)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className={`${cell} text-center`}>
                      <input
                        type="checkbox"
                        aria-label={field(copy.columns.guaranteed)}
                        checked={row.isGuaranteed}
                        onChange={(event) =>
                          update(row.key, { isGuaranteed: event.target.checked })
                        }
                      />
                    </td>
                    <td className={cell}>
                      <select
                        aria-label={field(copy.columns.occupancy)}
                        value={row.occupancy}
                        onChange={(event) => update(row.key, { occupancy: event.target.value })}
                        className={`${input} w-16`}
                      >
                        {OCCUPANCIES.map((value) => (
                          <option key={value} value={String(value)}>
                            {value}
                          </option>
                        ))}
                      </select>
                    </td>
                    {(
                      [
                        ['programPriceUsd', copy.columns.program, 'program'],
                        ['taxesUsd', copy.columns.taxes, 'taxes'],
                      ] as const
                    ).map(([key, name, issue]) => (
                      <td key={key} className={cell}>
                        <input
                          inputMode="decimal"
                          aria-label={field(name)}
                          aria-invalid={invalid(issue)}
                          value={row[key]}
                          onChange={(event) => update(row.key, { [key]: event.target.value })}
                          className={input}
                        />
                        {row[key] && !invalid(issue) && totals ? (
                          <Money usd={row[key]} rate={rate} />
                        ) : null}
                      </td>
                    ))}
                    <td className={cell}>
                      {totals ? <Money usd={totals.perPerson} rate={rate} /> : '—'}
                    </td>
                    <td className={cell}>
                      {totals ? <Money usd={totals.cabin} rate={rate} /> : '—'}
                    </td>
                    <td className={cell}>
                      <input
                        inputMode="decimal"
                        aria-label={field(copy.columns.previous)}
                        aria-invalid={invalid('previous')}
                        value={row.previousPriceUsd}
                        onChange={(event) =>
                          update(row.key, { previousPriceUsd: event.target.value })
                        }
                        className={input}
                      />
                      {totals?.discountPct ? (
                        <span className="text-xs font-bold text-navy">
                          {copy.discount(totals.discountPct)}
                        </span>
                      ) : null}
                    </td>
                    <td className={cell}>
                      <button
                        type="button"
                        aria-label={copy.remove(n)}
                        onClick={() => onChange(rows.filter((item) => item.key !== row.key))}
                        className="rounded-[var(--radius-field)] px-2 py-1 text-xs text-danger hover:bg-bg-soft"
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
      {summary.length > 0 ? (
        <ul role="alert" className="list-disc pl-5 text-sm text-danger">
          {summary.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      ) : null}
      <div>
        <button
          type="button"
          onClick={() =>
            onChange([
              ...rows,
              newFare(
                faresByDeparture && detail.departures.length === 1 ? detail.departures[0]!.id : '',
              ),
            ])
          }
          className="rounded-[var(--radius-field)] border border-navy px-4 py-2 text-sm text-navy hover:bg-bg-soft"
        >
          {copy.add}
        </button>
      </div>
    </div>
  );
}
