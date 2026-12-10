'use client';

import { useState, type FormEvent } from 'react';
import { z } from 'zod';
import {
  ApiRoutes,
  cancellationPolicySchema,
  formatNightRange,
  PENALTY_TYPES,
  type CancellationPolicy,
} from '@atlas/shared';
import { AuthField } from '@/components/admin/auth/auth-field';
import { ConfirmDialog } from '@/components/admin/catalog/confirm-dialog';
import { catalogCopy, policiesCopy as copy } from '@/data/catalog-copy';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient } from '@/lib/api-client';
import { amountToInput } from '@/lib/money-input';
import {
  emptyTier,
  hasPolicyErrors,
  POLICY_NAME_MAX,
  toPolicyDraft,
  toPolicyRequest,
  validatePolicy,
  type PolicyDraft,
  type TierDraft,
} from './policy-editor-state';

const inputClass =
  'w-full rounded-[var(--radius-field)] border bg-bg-soft px-2 py-1.5 text-sm text-navy outline-none focus:border-navy focus:bg-white';
const buttonClass =
  'rounded-[var(--radius-field)] px-3 py-1 text-sm transition disabled:opacity-60';

/** HU-CRU-01: políticas de cancelación de la naviera, con sus tramos (D-34). */
export function CancellationPoliciesEditor({
  cruiseLineId,
  initial,
}: {
  cruiseLineId: string;
  initial: CancellationPolicy[];
}) {
  const basePath = `${ApiRoutes.adminCruiseLines}/${cruiseLineId}/cancellation-policies`;
  const [policies, setPolicies] = useState(initial);
  const [editing, setEditing] = useState<{ id?: string; draft: PolicyDraft } | null>(null);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<CancellationPolicy | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const open = (policy?: CancellationPolicy) => {
    setEditing({ id: policy?.id, draft: toPolicyDraft(policy) });
    setTouched(false);
    setError(null);
  };
  const updateDraft = (patch: Partial<PolicyDraft>) =>
    setEditing((current) =>
      current ? { ...current, draft: { ...current.draft, ...patch } } : current,
    );
  const updateTier = (key: string, patch: Partial<TierDraft>) =>
    setEditing((current) =>
      current
        ? {
            ...current,
            draft: {
              ...current.draft,
              tiers: current.draft.tiers.map((tier) =>
                tier.key === key ? { ...tier, ...patch } : tier,
              ),
            },
          }
        : current,
    );

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setTouched(true);
    if (hasPolicyErrors(validatePolicy(editing.draft))) return;
    setSaving(true);
    setError(null);
    try {
      const options = { schema: cancellationPolicySchema, json: toPolicyRequest(editing.draft) };
      const saved = editing.id
        ? await apiClient.put(`${basePath}/${editing.id}`, options)
        : await apiClient.post(basePath, options);
      setPolicies((current) =>
        editing.id ? current.map((p) => (p.id === saved.id ? saved : p)) : [...current, saved],
      );
      setEditing(null);
    } catch (caught) {
      setError(adminActionError(caught));
    } finally {
      setSaving(false);
    }
  }

  async function remove(policy: CancellationPolicy) {
    setDeleteError(null);
    try {
      await apiClient.delete(`${basePath}/${policy.id}`, { schema: z.unknown() });
      setPolicies((current) => current.filter((p) => p.id !== policy.id));
      setToDelete(null);
    } catch (caught) {
      setDeleteError(adminActionError(caught));
    }
  }

  const errors = editing ? validatePolicy(editing.draft) : null;
  const show = touched && errors;

  return (
    <section aria-labelledby="policies-title" className="flex max-w-4xl flex-col gap-4">
      <header>
        <h2 id="policies-title" className="text-xl font-bold text-navy">
          {copy.title}
        </h2>
        <p className="text-sm text-gray-600">{copy.intro}</p>
      </header>

      {policies.length === 0 ? (
        <p className="rounded-card bg-white p-6 text-gray-600 shadow-card">{copy.empty}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {policies.map((policy) => (
            <li key={policy.id} className="rounded-card bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-navy">
                    {policy.name}{' '}
                    {policy.isActive ? null : (
                      <span className="rounded-pill bg-bg-soft px-2 text-xs text-gray-600">
                        {copy.inactive}
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-gray-600">{copy.nights(formatNightRange(policy))}</p>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    aria-label={copy.editLabel(policy.name)}
                    onClick={() => open(policy)}
                    className={`${buttonClass} text-navy hover:bg-navy-50`}
                  >
                    {copy.edit}
                  </button>
                  <button
                    type="button"
                    aria-label={copy.deleteLabel(policy.name)}
                    onClick={() => {
                      setDeleteError(null);
                      setToDelete(policy);
                    }}
                    className={`${buttonClass} text-danger hover:bg-danger-soft`}
                  >
                    {copy.delete}
                  </button>
                </div>
              </div>
              <ul className="mt-3 grid gap-1 text-sm text-navy sm:grid-cols-2">
                {policy.tiers.map((tier) => (
                  <li
                    key={`${tier.daysBeforeMin}`}
                    className="rounded-[var(--radius-field)] bg-bg-soft px-3 py-1.5"
                  >
                    <span className="font-bold">
                      {copy.range(tier.daysBeforeMin, tier.daysBeforeMax)}
                    </span>
                    {' → '}
                    {copy.penalty(tier.penaltyType, amountToInput(tier.penaltyValue))}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}

      {editing ? (
        <form
          noValidate
          onSubmit={(event) => void save(event)}
          className="flex flex-col gap-4 rounded-card bg-white p-6 shadow-card"
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <AuthField
              id="policy-name"
              className="sm:col-span-3"
              label={copy.fields.name}
              value={editing.draft.name}
              maxLength={POLICY_NAME_MAX}
              onChange={(event) => updateDraft({ name: event.target.value })}
              error={
                show && errors.name
                  ? errors.name === 'required'
                    ? catalogCopy.form.errors.required
                    : catalogCopy.form.errors.tooLong(POLICY_NAME_MAX)
                  : undefined
              }
            />
            <AuthField
              id="policy-min"
              label={copy.fields.minNights}
              inputMode="numeric"
              value={editing.draft.minNights}
              onChange={(event) => updateDraft({ minNights: event.target.value })}
              error={show && errors.minNights ? copy.errors.nightsInvalid : undefined}
            />
            <AuthField
              id="policy-max"
              label={copy.fields.maxNights}
              inputMode="numeric"
              value={editing.draft.maxNights}
              onChange={(event) => updateDraft({ maxNights: event.target.value })}
              error={
                show && errors.maxNights
                  ? errors.maxNights === 'order'
                    ? copy.errors.nightsOrder
                    : copy.errors.nightsInvalid
                  : undefined
              }
            />
            <label className="flex items-center gap-2 text-sm font-bold text-navy">
              <input
                type="checkbox"
                checked={editing.draft.isActive}
                onChange={(event) => updateDraft({ isActive: event.target.checked })}
                className="size-5 accent-navy"
              />
              {copy.fields.isActive}
            </label>
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-bold text-navy">{copy.tiers.legend}</legend>
            <p className="text-xs text-gray-600">{copy.tiers.hint}</p>
            {editing.draft.tiers.map((tier, index) => {
              const rowErrors = show ? (errors.tiers[index] ?? {}) : {};
              const n = index + 1;
              const cell = (invalid: boolean) =>
                `${inputClass} ${invalid ? 'border-danger bg-danger-soft/60' : 'border-transparent'}`;
              return (
                <div
                  key={tier.key}
                  className="grid grid-cols-2 items-center gap-2 sm:grid-cols-[1fr_1fr_1.4fr_1fr_auto]"
                >
                  <input
                    aria-label={copy.tiers.rowLabel(n, copy.tiers.from)}
                    placeholder={copy.tiers.from}
                    inputMode="numeric"
                    value={tier.daysBeforeMin}
                    aria-invalid={rowErrors.daysBeforeMin ? true : undefined}
                    onChange={(event) =>
                      updateTier(tier.key, { daysBeforeMin: event.target.value })
                    }
                    className={cell(Boolean(rowErrors.daysBeforeMin))}
                  />
                  <input
                    aria-label={copy.tiers.rowLabel(n, copy.tiers.to)}
                    placeholder={copy.tiers.to}
                    inputMode="numeric"
                    value={tier.daysBeforeMax}
                    aria-invalid={rowErrors.daysBeforeMax ? true : undefined}
                    onChange={(event) =>
                      updateTier(tier.key, { daysBeforeMax: event.target.value })
                    }
                    className={cell(Boolean(rowErrors.daysBeforeMax))}
                  />
                  <select
                    aria-label={copy.tiers.rowLabel(n, copy.tiers.type)}
                    value={tier.penaltyType}
                    onChange={(event) =>
                      updateTier(tier.key, {
                        penaltyType: event.target.value as TierDraft['penaltyType'],
                      })
                    }
                    className={cell(false)}
                  >
                    {PENALTY_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {copy.tiers.types[type]}
                      </option>
                    ))}
                  </select>
                  <input
                    aria-label={copy.tiers.rowLabel(n, copy.tiers.value)}
                    placeholder={copy.tiers.value}
                    inputMode="decimal"
                    value={tier.penaltyValue}
                    aria-invalid={rowErrors.penaltyValue ? true : undefined}
                    onChange={(event) => updateTier(tier.key, { penaltyValue: event.target.value })}
                    className={cell(Boolean(rowErrors.penaltyValue))}
                  />
                  <button
                    type="button"
                    aria-label={copy.tiers.remove(n)}
                    disabled={editing.draft.tiers.length === 1}
                    onClick={() =>
                      updateDraft({ tiers: editing.draft.tiers.filter((t) => t.key !== tier.key) })
                    }
                    className={`${buttonClass} text-danger hover:bg-danger-soft disabled:opacity-30`}
                  >
                    ✕
                  </button>
                </div>
              );
            })}
            <div>
              <button
                type="button"
                onClick={() => updateDraft({ tiers: [...editing.draft.tiers, emptyTier()] })}
                className={`${buttonClass} border border-navy text-navy hover:bg-navy-50`}
              >
                {copy.tiers.add}
              </button>
            </div>
            {show &&
            (errors.tierIssues.length > 0 ||
              errors.tiers.some((r) => Object.keys(r).length > 0)) ? (
              <ul
                role="alert"
                className="list-inside list-disc rounded-[var(--radius-field)] bg-danger-soft px-4 py-3 text-sm text-danger"
              >
                {errors.tierIssues.length > 0 ? (
                  errors.tierIssues.map((issue) => <li key={issue}>{issue}</li>)
                ) : (
                  <li>{copy.tiers.invalid}</li>
                )}
              </ul>
            ) : null}
          </fieldset>

          {error ? (
            <p
              role="alert"
              className="rounded-[var(--radius-field)] bg-danger-soft px-4 py-3 text-sm text-danger"
            >
              {error}
            </p>
          ) : null}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              aria-busy={saving}
              className="rounded-[var(--radius-field)] bg-navy px-5 py-2 text-sm font-bold text-white hover:bg-navy-light disabled:cursor-wait disabled:opacity-60"
            >
              {saving ? copy.saving : copy.save}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className={`${buttonClass} text-navy hover:bg-bg-soft`}
            >
              {copy.cancel}
            </button>
          </div>
        </form>
      ) : (
        <div>
          <button
            type="button"
            onClick={() => open()}
            className="rounded-[var(--radius-field)] border border-navy px-5 py-2 text-sm font-bold text-navy hover:bg-navy-50"
          >
            {copy.add}
          </button>
        </div>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title={toDelete ? copy.confirmDelete(toDelete.name) : ''}
        actions={
          <>
            <button
              type="button"
              onClick={() => setToDelete(null)}
              className={`${buttonClass} text-navy hover:bg-bg-soft`}
            >
              {copy.cancel}
            </button>
            {deleteError ? null : (
              <button
                type="button"
                onClick={() => toDelete && void remove(toDelete)}
                className={`${buttonClass} bg-danger font-bold text-white`}
              >
                {copy.delete}
              </button>
            )}
          </>
        }
      >
        {deleteError ? (
          <p role="alert" className="font-bold text-danger">
            {deleteError}
          </p>
        ) : (
          <p>{catalogCopy.actions.confirmDeleteBody}</p>
        )}
      </ConfirmDialog>
    </section>
  );
}
