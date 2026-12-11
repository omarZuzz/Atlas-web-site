'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ApiRoutes,
  INCLUSION_DETAIL_MAX,
  inclusionItemOptionsResponseSchema,
  normalizeForSearch,
  packageCruiseLineDefaultsSchema,
  quickInclusionItemResponseSchema,
  type InclusionItem,
  type InclusionKind,
  type PackageDetail,
} from '@atlas/shared';
import { AuthField } from '@/components/admin/auth/auth-field';
import { packageCopy } from '@/data/package-copy';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient } from '@/lib/api-client';
import {
  inclusionColumn,
  inclusionDetailTooLong,
  markInclusion,
  mergeCruiseLineInclusions,
  moveInclusion,
  sameInclusions,
  toInclusionRows,
  toInclusionsRequest,
  type InclusionRow,
} from './package-content-state';
import {
  StepFooter,
  cardClass,
  iconButtonClass,
  secondaryButtonClass,
  useStepSave,
} from './use-step-save';

const copy = packageCopy.inclusions;
const KINDS = ['INCLUDED', 'EXCLUDED'] as const;
const toggleClass = (on: boolean) =>
  [
    'rounded-pill px-3 py-1 text-xs font-bold',
    on ? 'bg-navy text-white' : 'bg-bg-soft text-navy hover:bg-navy-50',
  ].join(' ');

/**
 * Paso 5 · Incluye / No incluye (HU-CRU-19). Todo se marca a mano (D-58) y no hay mínimo ni
 * máximo (D-60). Marcar en una columna saca el ítem de la otra.
 */
export function PackageInclusionsStep({
  initial,
  onDirtyChange,
}: {
  initial: PackageDetail;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const [detail, setDetail] = useState(initial);
  const [saved, setSaved] = useState(() => toInclusionRows(initial));
  const [rows, setRows] = useState(saved);
  const [options, setOptions] = useState<InclusionItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState<'create' | 'defaults' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const { saving, status, error, save, clearStatus } = useStepSave(detail.id);

  const dirty = !sameInclusions(rows, saved);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  useEffect(() => {
    let active = true;
    apiClient
      .get(ApiRoutes.adminInclusionItemOptions, { schema: inclusionItemOptionsResponseSchema })
      .then((result) => {
        if (active) setOptions(result.data);
      })
      .catch(() => {
        if (active) setLoadError(copy.loadError);
      });
    return () => {
      active = false;
    };
  }, []);

  const kindOf = useMemo(() => new Map(rows.map((row) => [row.itemId, row.kind])), [rows]);
  const term = normalizeForSearch(search.trim());
  const matches = (options ?? []).filter(
    (item) => !term || normalizeForSearch(item.label).includes(term),
  );
  const exact = (options ?? []).some((item) => normalizeForSearch(item.label) === term);
  const tooLong = touched && inclusionDetailTooLong(rows);

  const change = (next: InclusionRow[]) => {
    clearStatus();
    setNotice(null);
    setRows(next);
  };
  const mark = (item: { id: string; label: string }, kind: InclusionKind) =>
    change(markInclusion(rows, item, kindOf.get(item.id) === kind ? null : kind));

  async function createItem() {
    const label = search.trim().replace(/\s+/g, ' ');
    if (!label) return;
    setBusy('create');
    setActionError(null);
    try {
      const { item } = await apiClient.post(ApiRoutes.adminInclusionItemQuick, {
        schema: quickInclusionItemResponseSchema,
        json: { label, icon: null, suggestedType: 'BOTH' },
      });
      setOptions((current) =>
        current?.some((row) => row.id === item.id) ? current : [...(current ?? []), item],
      );
      change(
        markInclusion(rows, item, item.suggestedType === 'EXCLUDED' ? 'EXCLUDED' : 'INCLUDED'),
      );
      setSearch('');
    } catch (caught) {
      setActionError(adminActionError(caught));
    } finally {
      setBusy(null);
    }
  }

  async function loadDefaults() {
    setBusy('defaults');
    setActionError(null);
    try {
      const defaults = await apiClient.get(
        `${ApiRoutes.adminPackages}/${detail.id}/cruise-line-defaults`,
        { schema: packageCruiseLineDefaultsSchema },
      );
      const merged = mergeCruiseLineInclusions(rows, defaults.inclusions);
      change(merged.rows);
      setNotice(copy.defaultsAdded(merged.added));
    } catch (caught) {
      setActionError(adminActionError(caught));
    } finally {
      setBusy(null);
    }
  }

  async function submit() {
    setTouched(true);
    if (inclusionDetailTooLong(rows)) return;
    const next = await save('inclusions', toInclusionsRequest(rows, detail.updatedAt), copy.saved);
    if (!next) return;
    const nextRows = toInclusionRows(next);
    setDetail(next);
    setSaved(nextRows);
    setRows(nextRows);
    setTouched(false);
  }

  return (
    <section aria-labelledby="inclusions-title" className={cardClass}>
      <h2 id="inclusions-title" className="text-lg font-bold text-navy">
        {copy.title}
      </h2>
      <p className="text-sm text-gray-600">{copy.intro}</p>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={busy !== null}
          aria-busy={busy === 'defaults'}
          onClick={() => void loadDefaults()}
          className={secondaryButtonClass}
        >
          {busy === 'defaults' ? copy.loadingDefaults : copy.loadDefaults}
        </button>
        <p role="status" className="text-sm text-gray-600">
          {notice}
        </p>
      </div>
      {actionError ? (
        <p role="alert" className="text-sm text-danger">
          {actionError}
        </p>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-3">
          <AuthField
            id="inclusions-search"
            label={copy.search}
            placeholder={copy.searchPlaceholder}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {loadError ? (
            <p role="alert" className="text-sm text-danger">
              {loadError}
            </p>
          ) : options === null ? (
            <p className="text-sm text-gray-600">{copy.loading}</p>
          ) : (
            <ul className="flex max-h-96 flex-col gap-1 overflow-y-auto">
              {matches.length === 0 ? (
                <li className="text-sm text-gray-600">{copy.noMatches}</li>
              ) : null}
              {matches.map((item) => {
                const kind = kindOf.get(item.id);
                return (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-[var(--radius-field)] px-2 py-1 hover:bg-bg-soft"
                  >
                    <span className="text-sm text-navy">{item.label}</span>
                    <span className="flex gap-1">
                      {KINDS.map((column) => (
                        <button
                          key={column}
                          type="button"
                          aria-pressed={kind === column}
                          aria-label={copy.markIn(item.label, copy.columns[column])}
                          onClick={() => mark(item, column)}
                          className={toggleClass(kind === column)}
                        >
                          {copy.columns[column]}
                        </button>
                      ))}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          {search.trim() && !exact && options !== null ? (
            <div>
              <button
                type="button"
                disabled={busy !== null}
                aria-busy={busy === 'create'}
                onClick={() => void createItem()}
                className={secondaryButtonClass}
              >
                {busy === 'create' ? copy.creating : copy.create(search.trim())}
              </button>
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-4">
          {KINDS.map((kind) => {
            const column = inclusionColumn(rows, kind);
            return (
              <div key={kind} className="flex flex-col gap-2">
                <h3 className="font-bold text-navy">
                  {copy.columns[kind]} ({column.length})
                </h3>
                {column.length === 0 ? (
                  <p className="text-sm text-gray-600">{copy.emptyColumn}</p>
                ) : (
                  <ol className="flex flex-col gap-2">
                    {column.map((row, index) => (
                      <li
                        key={row.key}
                        className="flex flex-col gap-2 rounded-[var(--radius-field)] border border-bg-soft p-3"
                      >
                        <div className="flex items-center gap-1">
                          <span className="flex-1 text-sm font-bold text-navy">{row.label}</span>
                          <button
                            type="button"
                            aria-label={copy.up(row.label)}
                            disabled={index === 0}
                            onClick={() => change(moveInclusion(rows, kind, index, index - 1))}
                            className={iconButtonClass}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            aria-label={copy.down(row.label)}
                            disabled={index === column.length - 1}
                            onClick={() => change(moveInclusion(rows, kind, index, index + 1))}
                            className={iconButtonClass}
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            aria-label={copy.remove(row.label)}
                            onClick={() =>
                              change(
                                markInclusion(rows, { id: row.itemId, label: row.label }, null),
                              )
                            }
                            className={iconButtonClass}
                          >
                            ✕
                          </button>
                        </div>
                        <AuthField
                          id={`inclusion-${row.key}-detail`}
                          label={copy.detail}
                          placeholder={copy.detailPlaceholder}
                          maxLength={INCLUSION_DETAIL_MAX}
                          value={row.detail}
                          onChange={(event) =>
                            change(
                              rows.map((item) =>
                                item.key === row.key
                                  ? { ...item, detail: event.target.value }
                                  : item,
                              ),
                            )
                          }
                        />
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {tooLong ? (
        <p role="alert" className="text-sm text-danger">
          {copy.detailTooLong(INCLUSION_DETAIL_MAX)}
        </p>
      ) : null}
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
