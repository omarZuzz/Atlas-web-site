'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import {
  ApiRoutes,
  CONDITIONS_BODY_MAX,
  conditionTemplateSchema,
  type ConditionTemplate,
} from '@atlas/shared';
import { conditionTemplateCopy as copy } from '@/data/catalog-copy';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient } from '@/lib/api-client';
import { ConditionBlocksView } from './condition-blocks-view';
import { validateConditionBody } from './condition-template-state';

const fieldClass =
  'rounded-[var(--radius-field)] border border-transparent bg-bg-soft px-4 py-3 font-normal text-[15px] text-navy outline-none focus:border-navy focus:bg-white';

/** HU-CRU-08 · D-44: edita el texto de la única plantilla general, con vista previa. */
export function ConditionTemplateForm({ initial }: { initial: ConditionTemplate | null }) {
  const router = useRouter();
  const [body, setBody] = useState(initial?.body ?? '');
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const issue = validateConditionBody(body);
  const issueMessage =
    touched && issue
      ? issue === 'tooLong'
        ? copy.errors.tooLong(CONDITIONS_BODY_MAX)
        : copy.errors.required
      : undefined;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched(true);
    if (issue) return;
    setSaving(true);
    setError(null);
    setStatus(null);
    try {
      const saved = await apiClient.put(ApiRoutes.adminConditionTemplate, {
        schema: conditionTemplateSchema,
        json: { body },
      });
      setBody(saved.body);
      setTouched(false);
      setStatus(copy.saved);
      router.refresh();
    } catch (caught) {
      setError(adminActionError(caught));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-2 rounded-card bg-white p-6 shadow-card">
          <label htmlFor="condition-body" className="text-[11px] font-bold text-navy-light">
            {copy.field}
          </label>
          <textarea
            id="condition-body"
            value={body}
            rows={18}
            required
            aria-invalid={Boolean(issueMessage)}
            aria-describedby="condition-body-hint"
            onChange={(event) => {
              setStatus(null);
              setBody(event.target.value);
            }}
            className={fieldClass}
          />
          <p id="condition-body-hint" className="px-1 text-xs text-gray-600">
            {copy.hint} {copy.count(body.trim().length, CONDITIONS_BODY_MAX)}
          </p>
          {issueMessage ? (
            <p role="alert" className="px-1 text-xs text-danger">
              {issueMessage}
            </p>
          ) : null}
        </div>
        <section
          aria-labelledby="condition-preview"
          className="flex flex-col gap-3 rounded-card bg-white p-6 shadow-card"
        >
          <h2 id="condition-preview" className="text-lg font-bold text-navy">
            {copy.preview}
          </h2>
          {body.trim() ? (
            <ConditionBlocksView text={body} />
          ) : (
            <p className="text-sm text-gray-600">{copy.previewEmpty}</p>
          )}
        </section>
      </div>
      {error ? (
        <p
          role="alert"
          className="rounded-[var(--radius-field)] bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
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
    </form>
  );
}
