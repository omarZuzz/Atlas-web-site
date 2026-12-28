'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import {
  ApiRoutes,
  CLP_ROUNDINGS,
  exchangeSettingsSchema,
  type ExchangeSettings,
} from '@atlas/shared';
import { AuthField } from '@/components/admin/auth/auth-field';
import { exchangeRateCopy } from '@/data/exchange-rate-copy';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { formatClp, formatExchangeRate, formatUsd } from '@/lib/format';
import { ExchangeRateCurrent } from './exchange-rate-current';
import {
  isDirty,
  PREVIEW_USD,
  previewFor,
  toDraft,
  toRequest,
  validateDraft,
  type ExchangeSettingsDraft,
} from './exchange-settings-state';

const copy = exchangeRateCopy.settings;
const LOGIN_PATH = '/admin/login?next=/admin/configuracion/tipo-de-cambio';

const errorMessage = (error: unknown): string => {
  if (!(error instanceof ApiClientError)) return copy.failed.generic;
  if (error.status === 0) return copy.failed.network;
  if (error.status === 403) return copy.failed.forbidden;
  if (error.status === 400 || error.status === 422) return error.userMessage;
  return copy.failed.generic;
};

/** HU-CRU-41: margen, redondeo y valor manual, con vista previa del monto en pesos. */
export function ExchangeSettingsForm({ initial }: { initial: ExchangeSettings }) {
  const router = useRouter();
  const [settings, setSettings] = useState(initial);
  const [draft, setDraft] = useState(() => toDraft(initial));
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const dirty = isDirty(settings, draft);
  const errors = validateDraft(draft);
  const preview = previewFor(settings, draft);

  // RNF-CRU-18: avisa antes de salir con cambios sin guardar.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const update = (patch: Partial<ExchangeSettingsDraft>) => {
    setSaved(false);
    setDraft((current) => ({ ...current, ...patch }));
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (Object.keys(errors).length > 0) {
      setShowErrors(true);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const latest = await apiClient.put(ApiRoutes.adminExchangeSettings, {
        schema: exchangeSettingsSchema,
        json: toRequest(draft),
      });
      setSettings(latest);
      setDraft(toDraft(latest));
      setShowErrors(false);
      setSaved(true);
      router.refresh();
    } catch (caught) {
      if (caught instanceof ApiClientError && caught.status === 401) {
        router.replace(LOGIN_PATH);
        return;
      }
      setError(errorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  const fieldError = (field: keyof typeof errors) => {
    const kind = errors[field];
    return showErrors && kind ? copy.errors[field][kind] : undefined;
  };

  return (
    <div className="flex flex-col gap-6">
      <ExchangeRateCurrent current={settings.current} />

      <form
        noValidate
        onSubmit={(event) => void submit(event)}
        aria-labelledby="fx-settings-title"
        className="flex flex-col gap-5 rounded-card bg-white p-6 shadow-card"
      >
        <header>
          <h2 id="fx-settings-title" className="text-xl font-bold text-navy">
            {copy.title}
          </h2>
          <p className="text-sm text-gray-600">{copy.intro}</p>
        </header>

        {error ? (
          <div
            role="alert"
            className="rounded-[var(--radius-field)] bg-danger-soft px-4 py-3 text-sm text-danger"
          >
            {error}
          </div>
        ) : null}

        <div className="max-w-xs">
          <AuthField
            id="fx-spread"
            label={copy.spreadLabel}
            inputMode="decimal"
            autoComplete="off"
            value={draft.spreadPct}
            onChange={(event) => update({ spreadPct: event.target.value })}
            error={fieldError('spreadPct')}
            aria-describedby="fx-spread-hint"
            disabled={saving}
          />
          <p id="fx-spread-hint" className="mt-1.5 px-1 text-xs text-gray-600">
            {copy.spreadHint}
          </p>
        </div>

        <fieldset className="flex flex-col gap-2" disabled={saving}>
          <legend className="mb-2 text-sm font-bold text-navy">{copy.roundingLegend}</legend>
          {CLP_ROUNDINGS.map((rounding) => (
            <label key={rounding} className="flex cursor-pointer items-center gap-2 text-navy">
              <input
                type="radio"
                name="fx-rounding"
                value={rounding}
                checked={draft.rounding === rounding}
                onChange={() => update({ rounding })}
                className="size-4 accent-navy"
              />
              {copy.roundings[rounding]}
            </label>
          ))}
        </fieldset>

        <div className="flex flex-col gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-navy">
            <input
              type="checkbox"
              checked={draft.manualEnabled}
              disabled={saving}
              onChange={(event) => update({ manualEnabled: event.target.checked })}
              className="size-5 accent-navy"
            />
            {copy.manualToggle}
          </label>
          {draft.manualEnabled ? (
            <div className="max-w-xs">
              <AuthField
                id="fx-manual"
                label={copy.manualLabel}
                inputMode="decimal"
                autoComplete="off"
                value={draft.manualRate}
                onChange={(event) => update({ manualRate: event.target.value })}
                error={fieldError('manualRate')}
                aria-describedby="fx-manual-hint"
                disabled={saving}
              />
              <p id="fx-manual-hint" className="mt-1.5 px-1 text-xs text-gray-600">
                {copy.manualHint}
              </p>
            </div>
          ) : null}
        </div>

        <div className="rounded-[var(--radius-field)] bg-bg-soft px-4 py-3" aria-live="polite">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-600">
            {copy.previewTitle}
          </p>
          <p className="text-sm text-navy">
            {preview
              ? copy.preview(
                  formatUsd(Number(PREVIEW_USD)),
                  formatClp(preview.clp),
                  formatExchangeRate(preview.rate),
                )
              : copy.previewUnavailable}
          </p>
        </div>

        <p role="status" className={saved ? 'text-sm font-bold text-navy' : 'sr-only'}>
          {saved ? copy.saved : ''}
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={!dirty || saving}
            aria-busy={saving}
            className="rounded-[var(--radius-field)] bg-navy px-5 py-2 text-sm font-bold text-white transition hover:bg-navy-light disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? copy.saving : copy.save}
          </button>
          {dirty ? (
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setDraft(toDraft(settings));
                setShowErrors(false);
                setError(null);
              }}
              className="rounded-[var(--radius-field)] px-4 py-2 text-sm text-navy transition hover:bg-bg-soft disabled:opacity-60"
            >
              {copy.discard}
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
}
