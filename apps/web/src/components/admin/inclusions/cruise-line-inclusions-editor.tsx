'use client';

import { useMemo, useState } from 'react';
import {
  ApiRoutes,
  INCLUSION_DETAIL_MAX,
  INCLUSION_KINDS,
  cruiseLineInclusionsResponseSchema,
  type CruiseLineInclusion,
  type InclusionItem,
} from '@atlas/shared';
import { moveItem } from '@/components/admin/catalog/sortable-state';
import { cruiseLineInclusionsCopy as copy } from '@/data/catalog-copy';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient } from '@/lib/api-client';
import {
  emptyInclusionRow,
  inclusionOptions,
  kindFor,
  toInclusionRows,
  toInclusionRowsRequest,
  validateInclusionRows,
  type InclusionRowDraft,
} from './cruise-line-inclusions-state';

const fieldClass =
  'w-full rounded-[var(--radius-field)] border border-transparent bg-bg-soft px-3 py-1.5 text-sm text-navy outline-none focus:border-navy focus:bg-white';
const iconButton =
  'rounded-[var(--radius-field)] px-2 py-1 text-sm text-navy hover:bg-bg-soft disabled:opacity-40';

/** D-35: ítems "Incluye / No incluye" habituales de la naviera, en su orden. */
export function CruiseLineInclusionsEditor({
  cruiseLineId,
  initial,
  activeItems,
}: {
  cruiseLineId: string;
  initial: CruiseLineInclusion[];
  activeItems: InclusionItem[];
}) {
  const [current, setCurrent] = useState(initial);
  const [rows, setRows] = useState(() => toInclusionRows(initial));
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const options = useMemo(() => inclusionOptions(activeItems, current), [activeItems, current]);
  const byId = useMemo(() => new Map(options.map((item) => [item.id, item])), [options]);
  const issue = validateInclusionRows(rows);
  const issueMessage =
    touched && issue
      ? issue === 'detailTooLong'
        ? copy.errors.detailTooLong(INCLUSION_DETAIL_MAX)
        : copy.errors[issue]
      : null;

  const change = (next: InclusionRowDraft[]) => {
    setStatus(null);
    setRows(next);
  };
  const updateRow = (key: string, patch: Partial<InclusionRowDraft>) =>
    change(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  async function save() {
    setTouched(true);
    if (issue) return;
    setSaving(true);
    setError(null);
    try {
      const saved = await apiClient.put(
        `${ApiRoutes.adminCruiseLines}/${cruiseLineId}/inclusions`,
        { schema: cruiseLineInclusionsResponseSchema, json: toInclusionRowsRequest(rows) },
      );
      setCurrent(saved.data);
      setRows(toInclusionRows(saved.data));
      setTouched(false);
      setStatus(copy.saved);
    } catch (caught) {
      setError(adminActionError(caught));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      aria-labelledby="cruise-line-inclusions"
      className="flex max-w-3xl flex-col gap-4 rounded-card bg-white p-6 shadow-card"
    >
      <div>
        <h2 id="cruise-line-inclusions" className="text-lg font-bold text-navy">
          {copy.title}
        </h2>
        <p className="text-sm text-gray-600">{copy.intro}</p>
      </div>
      {options.length === 0 ? <p className="text-sm text-gray-600">{copy.noOptions}</p> : null}
      {rows.length === 0 ? (
        <p className="text-sm text-gray-600">{copy.empty}</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {rows.map((row, index) => {
            const n = index + 1;
            return (
              <li
                key={row.key}
                className="grid gap-2 rounded-[var(--radius-field)] border border-gray-200 p-3 sm:grid-cols-[1fr_9rem_auto]"
              >
                <label className="flex flex-col gap-1 text-[11px] font-bold text-navy-light">
                  {copy.item}
                  <select
                    value={row.inclusionItemId}
                    aria-invalid={touched && !row.inclusionItemId}
                    onChange={(event) => {
                      const item = byId.get(event.target.value);
                      updateRow(row.key, {
                        inclusionItemId: event.target.value,
                        kind: kindFor(item, row.kind),
                      });
                    }}
                    className={fieldClass}
                  >
                    <option value="">{copy.pick}</option>
                    {options.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.isActive ? item.label : `${item.label} ${copy.inactive}`}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-[11px] font-bold text-navy-light">
                  {copy.kind}
                  <select
                    value={row.kind}
                    onChange={(event) =>
                      updateRow(row.key, {
                        kind: event.target.value === 'EXCLUDED' ? 'EXCLUDED' : 'INCLUDED',
                      })
                    }
                    className={fieldClass}
                  >
                    {INCLUSION_KINDS.map((kind) => (
                      <option key={kind} value={kind}>
                        {copy.kinds[kind]}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex items-end gap-1">
                  <button
                    type="button"
                    className={iconButton}
                    aria-label={copy.up(n)}
                    disabled={index === 0}
                    onClick={() => change(moveItem(rows, index, index - 1))}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className={iconButton}
                    aria-label={copy.down(n)}
                    disabled={index === rows.length - 1}
                    onClick={() => change(moveItem(rows, index, index + 1))}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className={`${iconButton} text-danger`}
                    aria-label={copy.remove(n)}
                    onClick={() => change(rows.filter((r) => r.key !== row.key))}
                  >
                    ✕
                  </button>
                </div>
                <label className="flex flex-col gap-1 text-[11px] font-bold text-navy-light sm:col-span-3">
                  {copy.detail}
                  <input
                    value={row.detail}
                    maxLength={INCLUSION_DETAIL_MAX}
                    placeholder={copy.detailPlaceholder}
                    onChange={(event) => updateRow(row.key, { detail: event.target.value })}
                    className={fieldClass}
                  />
                </label>
              </li>
            );
          })}
        </ol>
      )}
      {issueMessage ? (
        <p role="alert" className="text-sm text-danger">
          {issueMessage}
        </p>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="rounded-[var(--radius-field)] bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => change([...rows, emptyInclusionRow()])}
          disabled={options.length === 0}
          className="rounded-[var(--radius-field)] border border-navy px-4 py-2 text-sm text-navy hover:bg-bg-soft disabled:opacity-50"
        >
          {copy.add}
        </button>
        <button
          type="button"
          onClick={() => void save()}
          disabled={saving}
          aria-busy={saving}
          className="rounded-[var(--radius-field)] bg-navy px-5 py-2 text-sm font-bold text-white hover:bg-navy-light disabled:cursor-wait disabled:opacity-60"
        >
          {saving ? copy.saving : copy.save}
        </button>
        <p role="status" className="text-sm text-gray-600">
          {status}
        </p>
      </div>
    </section>
  );
}
