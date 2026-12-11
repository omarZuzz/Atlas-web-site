'use client';

import { useEffect, useState } from 'react';
import {
  ApiRoutes,
  CONDITIONS_BODY_MAX,
  EXTRA_DESCRIPTION_MAX,
  EXTRA_NAME_MAX,
  PACKAGE_EXTRAS_MAX,
  PENALTY_TYPES,
  describeTierIssue,
  packageCruiseLineDefaultsSchema,
  type PackageCruiseLineDefaults,
  type PackageDetail,
  type PenaltyType,
} from '@atlas/shared';
import { AuthField } from '@/components/admin/auth/auth-field';
import { ConditionBlocksView } from '@/components/admin/conditions/condition-blocks-view';
import { packageCopy } from '@/data/package-copy';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient } from '@/lib/api-client';
import {
  conditionsModified,
  emptyExtra,
  emptyTier,
  hasTermsErrors,
  sameTerms,
  toTermsDraft,
  toTermsRequest,
  toTierRows,
  validateTerms,
  type ExtraRow,
  type TermsDraft,
  type TierRow,
} from './package-content-state';
import { SelectField, textAreaClass } from './select-field';
import {
  StepFooter,
  cardClass,
  iconButtonClass,
  secondaryButtonClass,
  useStepSave,
} from './use-step-save';

const copy = packageCopy.terms;
const cellClass = (invalid: boolean) =>
  [
    'w-full rounded-[var(--radius-field)] border bg-bg-soft px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:bg-white',
    invalid ? 'border-danger bg-danger-soft/60' : 'border-transparent',
  ].join(' ');
const alertClass = 'rounded-[var(--radius-field)] bg-danger-soft px-4 py-3 text-sm text-danger';

/**
 * Paso 7 · Condiciones (HU-CRU-21), política de cancelación (HU-CRU-22), propinas y
 * adicionales (HU-CRU-23). Se guarda todo junto con `PUT /terms`.
 */
export function PackageTermsStep({
  initial,
  onDirtyChange,
}: {
  initial: PackageDetail;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const [detail, setDetail] = useState(initial);
  const [saved, setSaved] = useState(() => toTermsDraft(initial));
  const [draft, setDraft] = useState(saved);
  const [touched, setTouched] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [busy, setBusy] = useState<'policy' | 'tips' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const { saving, status, error, save, clearStatus } = useStepSave(detail.id);

  const dirty = !sameTerms(draft, saved);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  const errors = validateTerms(draft);
  const template = detail.conditionTemplateBody;
  const modified = conditionsModified(draft, template);

  const change = (patch: Partial<TermsDraft>) => {
    clearStatus();
    setNotice(null);
    setDraft((current) => ({ ...current, ...patch }));
  };
  const updateTier = (key: string, patch: Partial<TierRow>) =>
    change({ tiers: draft.tiers.map((row) => (row.key === key ? { ...row, ...patch } : row)) });
  const updateExtra = (key: string, patch: Partial<ExtraRow>) =>
    change({ extras: draft.extras.map((row) => (row.key === key ? { ...row, ...patch } : row)) });

  function restoreTemplate() {
    if (template === null || !window.confirm(copy.confirmRestore)) return;
    change({ conditionsBody: template });
  }

  async function loadDefaults(): Promise<PackageCruiseLineDefaults | null> {
    setActionError(null);
    try {
      return await apiClient.get(`${ApiRoutes.adminPackages}/${detail.id}/cruise-line-defaults`, {
        schema: packageCruiseLineDefaultsSchema,
      });
    } catch (caught) {
      setActionError(adminActionError(caught));
      return null;
    }
  }

  async function reloadPolicy() {
    if (draft.tiers.length > 0 && !window.confirm(copy.confirmReloadPolicy)) return;
    setBusy('policy');
    const defaults = await loadDefaults();
    setBusy(null);
    if (!defaults) return;
    if (!defaults.cancellationTiers) {
      setNotice(copy.noPolicy);
      return;
    }
    change({ tiers: toTierRows(defaults.cancellationTiers) });
  }

  async function reloadTips() {
    setBusy('tips');
    const defaults = await loadDefaults();
    setBusy(null);
    if (!defaults) return;
    change({
      tipsPrepaid: defaults.tips.prepaidPerNightUsd ?? '',
      tipsOnboard: defaults.tips.onboardPerNightUsd ?? '',
    });
  }

  async function submit() {
    setTouched(true);
    if (hasTermsErrors(errors)) return;
    const next = await save('terms', toTermsRequest(draft, detail.updatedAt), copy.saved);
    if (!next) return;
    const nextDraft = toTermsDraft(next);
    setDetail(next);
    setSaved(nextDraft);
    setDraft(nextDraft);
    setTouched(false);
  }

  const tierIssues = errors.tiers.map(describeTierIssue);
  const penaltyText = (type: PenaltyType, value: string) =>
    type === 'PERCENT_OF_TOTAL' ? copy.previewPercent(value) : copy.previewFixed(value);
  const previewTiers =
    errors.tierNumbers.length === 0
      ? draft.tiers.map((row) => ({
          key: row.key,
          text: copy.previewTier(
            Number(row.daysBeforeMin),
            row.daysBeforeMax.trim() ? Number(row.daysBeforeMax) : null,
            penaltyText(row.penaltyType, row.penaltyValue.trim()),
          ),
        }))
      : [];

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="conditions-title" className={cardClass}>
        <h2 id="conditions-title" className="text-lg font-bold text-navy">
          {copy.conditionsTitle}
        </h2>
        {template === null ? (
          <p className="rounded-[var(--radius-field)] bg-bg-soft px-4 py-3 text-sm text-navy">
            {copy.noTemplate}
          </p>
        ) : null}
        <div className="flex flex-col gap-1">
          <label htmlFor="terms-conditions" className="text-[11px] font-bold text-navy-light">
            {copy.conditions}
          </label>
          <textarea
            id="terms-conditions"
            rows={12}
            value={draft.conditionsBody}
            aria-invalid={touched && errors.conditions ? true : undefined}
            aria-describedby="terms-conditions-hint"
            onChange={(event) => change({ conditionsBody: event.target.value })}
            className={textAreaClass}
          />
          <p id="terms-conditions-hint" className="px-1 text-xs text-gray-600">
            {copy.conditionsHint}
          </p>
          {touched && errors.conditions ? (
            <p role="alert" className="px-1 text-xs text-danger">
              {copy.conditionsTooLong(CONDITIONS_BODY_MAX)}
            </p>
          ) : null}
        </div>
        {modified ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-pill bg-gold-light px-3 py-1 text-xs font-bold text-gold-deep">
              {copy.modified}
            </span>
            <button type="button" onClick={restoreTemplate} className={secondaryButtonClass}>
              {copy.restore}
            </button>
          </div>
        ) : null}
      </section>

      <section aria-labelledby="cancellation-title" className={cardClass}>
        <h2 id="cancellation-title" className="text-lg font-bold text-navy">
          {copy.cancellationTitle}
        </h2>
        <p className="text-sm text-gray-600">{copy.cancellationHint}</p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={busy !== null}
            aria-busy={busy === 'policy'}
            onClick={() => void reloadPolicy()}
            className={secondaryButtonClass}
          >
            {copy.reloadPolicy}
          </button>
          <p role="status" className="text-sm text-gray-600">
            {notice}
          </p>
        </div>
        {actionError ? (
          <p role="alert" className={alertClass}>
            {actionError}
          </p>
        ) : null}
        {draft.tiers.length === 0 ? (
          <p className="text-sm text-gray-600">{copy.noTiers}</p>
        ) : (
          <div className="flex flex-col gap-2">
            <div className="hidden grid-cols-[1fr_1fr_1.4fr_1fr_auto] gap-2 text-[11px] font-bold text-navy-light sm:grid">
              <span>{copy.from}</span>
              <span>
                {copy.to} <span className="font-normal">({copy.toHint})</span>
              </span>
              <span>{copy.penaltyType}</span>
              <span>{copy.penaltyValue}</span>
              <span aria-hidden="true" />
            </div>
            {draft.tiers.map((row, index) => {
              const n = index + 1;
              const invalid = touched && errors.tierNumbers.includes(n);
              return (
                <div
                  key={row.key}
                  className="grid grid-cols-2 items-center gap-2 sm:grid-cols-[1fr_1fr_1.4fr_1fr_auto]"
                >
                  <input
                    aria-label={`${copy.from} · ${n}`}
                    inputMode="numeric"
                    value={row.daysBeforeMin}
                    aria-invalid={invalid ? true : undefined}
                    onChange={(event) => updateTier(row.key, { daysBeforeMin: event.target.value })}
                    className={cellClass(invalid)}
                  />
                  <input
                    aria-label={`${copy.to} · ${n}`}
                    placeholder={copy.toHint}
                    inputMode="numeric"
                    value={row.daysBeforeMax}
                    aria-invalid={invalid ? true : undefined}
                    onChange={(event) => updateTier(row.key, { daysBeforeMax: event.target.value })}
                    className={cellClass(invalid)}
                  />
                  <select
                    aria-label={`${copy.penaltyType} · ${n}`}
                    value={row.penaltyType}
                    onChange={(event) =>
                      updateTier(row.key, { penaltyType: event.target.value as PenaltyType })
                    }
                    className={cellClass(false)}
                  >
                    {PENALTY_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {copy.penaltyTypes[type]}
                      </option>
                    ))}
                  </select>
                  <input
                    aria-label={`${copy.penaltyValue} · ${n}`}
                    inputMode="decimal"
                    value={row.penaltyValue}
                    aria-invalid={invalid ? true : undefined}
                    onChange={(event) => updateTier(row.key, { penaltyValue: event.target.value })}
                    className={cellClass(invalid)}
                  />
                  <button
                    type="button"
                    aria-label={copy.removeTier(n)}
                    onClick={() =>
                      change({ tiers: draft.tiers.filter((tier) => tier.key !== row.key) })
                    }
                    className={`${iconButtonClass} text-danger hover:bg-danger-soft`}
                  >
                    ✕
                  </button>
                </div>
              );
            })}
          </div>
        )}
        <div>
          <button
            type="button"
            onClick={() => change({ tiers: [...draft.tiers, emptyTier()] })}
            className={secondaryButtonClass}
          >
            {copy.addTier}
          </button>
        </div>
        {touched && (errors.tierNumbers.length > 0 || tierIssues.length > 0) ? (
          <ul role="alert" className={`list-inside list-disc ${alertClass}`}>
            {errors.tierNumbers.length > 0 ? (
              <li>{copy.tierNumbers(errors.tierNumbers.join(', '))}</li>
            ) : null}
            {tierIssues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        ) : null}
      </section>

      <section aria-labelledby="tips-title" className={cardClass}>
        <h2 id="tips-title" className="text-lg font-bold text-navy">
          {copy.tipsTitle}
        </h2>
        <label className="flex items-center gap-2 text-sm text-navy">
          <input
            type="checkbox"
            checked={draft.tipsIncluded}
            onChange={(event) => change({ tipsIncluded: event.target.checked })}
          />
          {copy.tipsIncluded}
        </label>
        {draft.tipsIncluded ? null : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <AuthField
                id="terms-tips-prepaid"
                label={copy.tipsPrepaid}
                inputMode="decimal"
                value={draft.tipsPrepaid}
                onChange={(event) => change({ tipsPrepaid: event.target.value })}
                error={touched && errors.tips ? copy.tipsInvalid : undefined}
              />
              <AuthField
                id="terms-tips-onboard"
                label={copy.tipsOnboard}
                inputMode="decimal"
                value={draft.tipsOnboard}
                onChange={(event) => change({ tipsOnboard: event.target.value })}
              />
            </div>
            <div>
              <button
                type="button"
                disabled={busy !== null}
                aria-busy={busy === 'tips'}
                onClick={() => void reloadTips()}
                className={secondaryButtonClass}
              >
                {copy.reloadTips}
              </button>
            </div>
          </>
        )}
      </section>

      <section aria-labelledby="extras-title" className={cardClass}>
        <h2 id="extras-title" className="text-lg font-bold text-navy">
          {copy.extrasTitle}
        </h2>
        {draft.extras.length === 0 ? (
          <p className="text-sm text-gray-600">{copy.extrasEmpty}</p>
        ) : null}
        {draft.extras.map((extra, index) => {
          const n = index + 1;
          const issues = touched ? (errors.extras[extra.key] ?? []) : [];
          return (
            <fieldset
              key={extra.key}
              className="flex flex-col gap-3 rounded-[var(--radius-field)] border border-navy-50 p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <legend className="text-sm font-bold text-navy">{copy.extra(n)}</legend>
                <button
                  type="button"
                  aria-label={copy.removeExtra(n)}
                  onClick={() =>
                    change({ extras: draft.extras.filter((row) => row.key !== extra.key) })
                  }
                  className={`${iconButtonClass} text-danger hover:bg-danger-soft`}
                >
                  ✕
                </button>
              </div>
              <AuthField
                id={`extra-${extra.key}-name`}
                label={copy.extraName}
                maxLength={EXTRA_NAME_MAX}
                value={extra.name}
                onChange={(event) => updateExtra(extra.key, { name: event.target.value })}
                error={issues.includes('name') ? copy.extraIssues.name : undefined}
              />
              <div className="flex flex-col gap-1">
                <label
                  htmlFor={`extra-${extra.key}-description`}
                  className="text-[11px] font-bold text-navy-light"
                >
                  {copy.extraDescription}
                </label>
                <textarea
                  id={`extra-${extra.key}-description`}
                  rows={2}
                  maxLength={EXTRA_DESCRIPTION_MAX}
                  value={extra.description}
                  onChange={(event) => updateExtra(extra.key, { description: event.target.value })}
                  className={textAreaClass}
                />
                {issues.includes('description') ? (
                  <p role="alert" className="px-1 text-xs text-danger">
                    {copy.extraIssues.description}
                  </p>
                ) : null}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <AuthField
                  id={`extra-${extra.key}-price`}
                  label={copy.extraPrice}
                  inputMode="decimal"
                  value={extra.priceUsd}
                  onChange={(event) => updateExtra(extra.key, { priceUsd: event.target.value })}
                  error={issues.includes('price') ? copy.extraIssues.price : undefined}
                />
                <SelectField
                  id={`extra-${extra.key}-variant`}
                  label={copy.extraVariant}
                  placeholder={copy.noVariant}
                  options={detail.fareVariants}
                  value={extra.variantId}
                  onChange={(event) => updateExtra(extra.key, { variantId: event.target.value })}
                />
              </div>
            </fieldset>
          );
        })}
        <div>
          <button
            type="button"
            disabled={draft.extras.length >= PACKAGE_EXTRAS_MAX}
            onClick={() => change({ extras: [...draft.extras, emptyExtra()] })}
            className={secondaryButtonClass}
          >
            {copy.addExtra}
          </button>
        </div>
        {touched && errors.tooManyExtras ? (
          <p role="alert" className={alertClass}>
            {copy.tooManyExtras(PACKAGE_EXTRAS_MAX)}
          </p>
        ) : null}
      </section>

      <section aria-labelledby="terms-preview-title" className={cardClass}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="terms-preview-title" className="text-lg font-bold text-navy">
            {copy.preview}
          </h2>
          <button
            type="button"
            aria-expanded={showPreview}
            onClick={() => setShowPreview((current) => !current)}
            className={secondaryButtonClass}
          >
            {showPreview ? copy.hidePreview : copy.showPreview}
          </button>
        </div>
        {showPreview ? (
          <div className="flex flex-col gap-4">
            <ConditionBlocksView text={draft.conditionsBody} />
            {previewTiers.length > 0 ? (
              <div className="flex flex-col gap-2 text-sm text-navy">
                <h3 className="font-bold">{copy.cancellationTitle}</h3>
                <ul className="list-disc pl-5">
                  {previewTiers.map((tier) => (
                    <li key={tier.key}>{tier.text}</li>
                  ))}
                </ul>
                {detail.includesFlights ? <p>{copy.flightNote}</p> : null}
              </div>
            ) : null}
          </div>
        ) : null}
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
