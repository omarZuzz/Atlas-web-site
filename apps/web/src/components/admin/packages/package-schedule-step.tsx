'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  ApiRoutes,
  packageDetailSchema,
  packagePublishCheckSchema,
  type PackageDetail,
  type PackagePublishCheck,
} from '@atlas/shared';
import { AuthField } from '@/components/admin/auth/auth-field';
import { packageCopy } from '@/data/package-copy';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient } from '@/lib/api-client';
import { formatDateTime } from '@/lib/format';
import {
  sameSchedule,
  toScheduleDraft,
  toScheduleRequest,
  validateSchedule,
  type ScheduleDraft,
} from './package-schedule-state';
import { stepHref } from './package-steps';
import { StepFooter, cardClass, saveButtonClass, useStepSave } from './use-step-save';

const copy = packageCopy.schedule;

/** `AAAA-MM-DDTHH:mm` (ya en hora de Santiago) → `dd/mm/aaaa HH:mm`. */
const formatLocalDateTime = (value: string): string => {
  const [date = '', time = ''] = value.split('T');
  const [year, month, day] = date.split('-');
  return `${day}/${month}/${year} ${time}`;
};
const alertClass = 'rounded-[var(--radius-field)] bg-danger-soft px-4 py-3 text-sm text-danger';

/**
 * Paso 8 · Vigencia (versión mínima de HU-CRU-30, D-64) y publicación (HU-CRU-29 adaptada, D-63):
 * la lista completa de faltantes, con enlace al paso de cada uno, y el botón "Publicar".
 */
export function PackageScheduleStep({
  initial,
  canPublish,
  onDirtyChange,
}: {
  initial: PackageDetail;
  canPublish: boolean;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const router = useRouter();
  const [detail, setDetail] = useState(initial);
  const [saved, setSaved] = useState(() => toScheduleDraft(initial));
  const [draft, setDraft] = useState(saved);
  const [touched, setTouched] = useState(false);
  const [check, setCheck] = useState<{ version: string; result: PackagePublishCheck | null }>({
    version: '',
    result: null,
  });
  const [checkError, setCheckError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishStatus, setPublishStatus] = useState<string | null>(null);
  const { saving, status, error, save, clearStatus } = useStepSave(detail.id);

  const dirty = !sameSchedule(draft, saved);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  // La lista de faltantes se vuelve a pedir cada vez que el paquete cambia de versión.
  useEffect(() => {
    let active = true;
    apiClient
      .get(`${ApiRoutes.adminPackages}/${detail.id}/publish-check`, {
        schema: packagePublishCheckSchema,
      })
      .then((result) => {
        if (active) setCheck({ version: detail.updatedAt, result });
      })
      .catch(() => {
        if (active) setCheckError(copy.checkError);
      });
    return () => {
      active = false;
    };
  }, [detail.id, detail.updatedAt]);

  const issues = validateSchedule(draft);
  const show = touched ? issues : [];
  const result = check.version === detail.updatedAt ? check.result : null;
  const published = detail.status === 'PUBLISHED';
  // HU-CRU-33: un vencido se reactiva con la misma revisión que Publicar (D-73).
  const expired = detail.expiredReason !== null;
  const suggestion =
    result?.suggestedDeadline && !draft.saleDeadlineAt ? result.suggestedDeadline : null;
  // Mismo formato `AAAA-MM-DDTHH:mm`: se comparan como texto.
  const latest =
    result?.latestDeadline && draft.saleDeadlineAt > result.latestDeadline
      ? result.latestDeadline
      : null;
  const scheduledAt = result?.scheduledFor ?? null;
  const change = (patch: Partial<ScheduleDraft>) => {
    clearStatus();
    setDraft((current) => ({ ...current, ...patch }));
  };

  async function submit() {
    setTouched(true);
    if (issues.length > 0) return;
    const next = await save('schedule', toScheduleRequest(draft, detail.updatedAt), copy.saved);
    if (!next) return;
    const nextDraft = toScheduleDraft(next);
    setDetail(next);
    setSaved(nextDraft);
    setDraft(nextDraft);
    setTouched(false);
    router.refresh();
  }

  async function publish() {
    const wasExpired = detail.expiredReason !== null;
    if (!window.confirm(wasExpired ? copy.confirmReactivate : copy.confirmPublish)) return;
    setPublishing(true);
    setPublishError(null);
    setPublishStatus(null);
    try {
      const next: PackageDetail = await apiClient.post(
        `${ApiRoutes.adminPackages}/${detail.id}/publish`,
        { schema: packageDetailSchema, json: { updatedAt: detail.updatedAt } },
      );
      setDetail(next);
      setPublishStatus(wasExpired ? copy.reactivated : copy.published);
      router.refresh();
    } catch (caught) {
      setPublishError(adminActionError(caught));
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="schedule-title" className={cardClass}>
        <h2 id="schedule-title" className="text-lg font-bold text-navy">
          {copy.title}
        </h2>
        <p className="text-sm text-gray-600">{copy.intro}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <AuthField
              id="schedule-deadline"
              label={copy.deadline}
              type="datetime-local"
              value={draft.saleDeadlineAt}
              onChange={(event) => change({ saleDeadlineAt: event.target.value })}
              error={show.includes('deadline') ? copy.invalid : undefined}
            />
            <p className="px-1 text-xs text-gray-600">{copy.deadlineHint}</p>
            {suggestion ? (
              <p className="flex flex-wrap items-center gap-2 px-1 text-xs text-navy">
                {copy.suggested(formatLocalDateTime(suggestion))}
                <button
                  type="button"
                  className="font-bold underline"
                  onClick={() => change({ saleDeadlineAt: suggestion })}
                >
                  {copy.useSuggested}
                </button>
              </p>
            ) : null}
            {latest ? (
              <p
                role="alert"
                className="flex flex-wrap items-center gap-2 px-1 text-xs text-danger"
              >
                {copy.afterLastDeparture(formatLocalDateTime(latest))}
                <button
                  type="button"
                  className="font-bold underline"
                  onClick={() => change({ saleDeadlineAt: latest })}
                >
                  {copy.useLatest}
                </button>
              </p>
            ) : null}
          </div>
          <div className="flex flex-col gap-1">
            <AuthField
              id="schedule-publish-from"
              label={copy.publishFrom}
              type="datetime-local"
              value={draft.publishFrom}
              onChange={(event) => change({ publishFrom: event.target.value })}
              error={
                show.includes('publishFrom')
                  ? copy.invalid
                  : show.includes('order')
                    ? copy.order
                    : undefined
              }
            />
            <p className="px-1 text-xs text-gray-600">{copy.publishFromHint}</p>
          </div>
        </div>
        <StepFooter
          saving={saving}
          status={status}
          error={error}
          label={copy.save}
          savingLabel={packageCopy.saving}
          onSave={() => void submit()}
        />
      </section>

      <section aria-labelledby="publish-title" className={cardClass}>
        <h2 id="publish-title" className="text-lg font-bold text-navy">
          {copy.publishTitle}
        </h2>
        <p className="text-sm text-navy">{copy.statusNow(packageCopy.statuses[detail.status])}</p>
        {detail.expiredReason ? (
          <p className="text-sm text-navy">{copy.expired[detail.expiredReason]}</p>
        ) : null}
        {published ? (
          <p className="text-sm text-gray-600">{copy.alreadyPublished}</p>
        ) : (
          <>
            {checkError ? (
              <p role="alert" className={alertClass}>
                {checkError}
              </p>
            ) : !result ? (
              <p role="status" className="text-sm text-gray-600">
                {copy.checking}
              </p>
            ) : result.ready ? (
              <p className="text-sm text-navy">{copy.ready}</p>
            ) : (
              <div className="flex flex-col gap-2 text-sm text-navy">
                <p className="font-bold">{copy.missing(result.issues.length)}</p>
                <ul className="list-disc pl-5">
                  {result.issues.map((issue) => (
                    <li key={issue.code}>
                      {issue.message}{' '}
                      <Link href={stepHref(detail.id, issue.step)} className="underline">
                        {copy.goToStep(issue.step, packageCopy.steps.names[issue.step - 1] ?? '')}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {scheduledAt ? (
              <p className="text-sm text-gray-600">{copy.scheduled(formatDateTime(scheduledAt))}</p>
            ) : null}
            {!canPublish ? (
              <p className="text-sm text-gray-600">
                {expired ? copy.noPermissionReactivate : copy.noPermission}
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={publishing || dirty || !result?.ready || scheduledAt !== null}
                  aria-busy={publishing}
                  onClick={() => void publish()}
                  className={saveButtonClass}
                >
                  {publishing
                    ? expired
                      ? copy.reactivating
                      : copy.publishing
                    : expired
                      ? copy.reactivate
                      : copy.publish}
                </button>
                {dirty ? <p className="text-sm text-gray-600">{copy.unsavedFirst}</p> : null}
              </div>
            )}
          </>
        )}
        {publishError ? (
          <p role="alert" className={alertClass}>
            {publishError}
          </p>
        ) : null}
        <p role="status" className="text-sm text-gray-600">
          {publishStatus}
        </p>
      </section>
    </div>
  );
}
