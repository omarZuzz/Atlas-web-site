'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ApiRoutes, packageDetailSchema, type PackageDetail } from '@atlas/shared';
import { packageCopy } from '@/data/package-copy';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient } from '@/lib/api-client';

const copy = packageCopy.lifecycle;
const buttonClass =
  'rounded-[var(--radius-field)] border border-navy px-4 py-2 text-sm font-bold text-navy transition hover:bg-navy-50 disabled:opacity-60';
const dangerClass =
  'rounded-[var(--radius-field)] bg-navy px-4 py-2 text-sm font-bold text-white transition hover:bg-navy-light disabled:opacity-60';
const fieldClass = 'w-full rounded-[var(--radius-field)] border border-gray-300 px-3 py-2 text-sm';

type Panel = 'unpublish' | 'trash' | null;

/**
 * HU-CRU-27 y HU-CRU-28 · Despublicar con motivo, enviar a la papelera escribiendo el título y
 * restaurar. La API valida siempre el permiso; aquí solo se muestran los botones que aplican.
 */
export function PackageStatusActions({
  detail,
  canPublish,
  canTrash,
}: {
  detail: PackageDetail;
  canPublish: boolean;
  canTrash: boolean;
}) {
  const router = useRouter();
  const [panel, setPanel] = useState<Panel>(null);
  const [reason, setReason] = useState('');
  const [confirmTitle, setConfirmTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const base = `${ApiRoutes.adminPackages}/${detail.id}`;

  async function send(path: string, json: object, done: string, after?: () => void) {
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      await apiClient.post(`${base}/${path}`, { schema: packageDetailSchema, json });
      setPanel(null);
      setStatus(done);
      if (after) after();
      else router.refresh();
    } catch (caught) {
      setError(adminActionError(caught));
    } finally {
      setBusy(false);
    }
  }

  function unpublish(event: FormEvent) {
    event.preventDefault();
    if (!reason.trim()) {
      setError(copy.reasonRequired);
      return;
    }
    void send(
      'unpublish',
      { updatedAt: detail.updatedAt, reason: reason.trim() },
      copy.unpublished,
    );
  }

  function trash(event: FormEvent) {
    event.preventDefault();
    if (confirmTitle.trim() !== detail.title.trim()) {
      setError(copy.confirmTitleMismatch);
      return;
    }
    void send('trash', { updatedAt: detail.updatedAt, confirmTitle }, '', () =>
      router.push('/admin/paquetes?pestana=papelera'),
    );
  }

  const open = (next: Panel) => {
    setPanel(next);
    setError(null);
    setStatus(null);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        <Link href={`/admin/paquetes/${detail.id}/historial`} className={buttonClass}>
          {copy.history}
        </Link>
        {detail.status === 'PUBLISHED' && canPublish ? (
          <button type="button" className={buttonClass} onClick={() => open('unpublish')}>
            {copy.unpublish}
          </button>
        ) : null}
        {detail.status !== 'TRASHED' && canTrash ? (
          <button type="button" className={buttonClass} onClick={() => open('trash')}>
            {copy.trash}
          </button>
        ) : null}
        {detail.status === 'TRASHED' && canTrash ? (
          <button
            type="button"
            className={dangerClass}
            disabled={busy}
            onClick={() => void send('restore', { updatedAt: detail.updatedAt }, copy.restored)}
          >
            {busy ? copy.working : copy.restore}
          </button>
        ) : null}
      </div>

      {panel === 'unpublish' ? (
        <form
          onSubmit={unpublish}
          aria-labelledby="unpublish-title"
          className="flex max-w-xl flex-col gap-3 rounded-card bg-white p-5 shadow-card"
        >
          <h2 id="unpublish-title" className="font-bold text-navy">
            {copy.unpublishTitle}
          </h2>
          <p className="text-sm text-gray-600">{copy.unpublishIntro}</p>
          <label className="flex flex-col gap-1 text-sm text-navy">
            {copy.reason}
            <textarea
              className={fieldClass}
              rows={2}
              maxLength={255}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </label>
          <div className="flex gap-3">
            <button type="submit" className={dangerClass} disabled={busy}>
              {busy ? copy.working : copy.confirmUnpublish}
            </button>
            <button type="button" className={buttonClass} onClick={() => open(null)}>
              {copy.cancel}
            </button>
          </div>
        </form>
      ) : null}

      {panel === 'trash' ? (
        <form
          onSubmit={trash}
          aria-labelledby="trash-title"
          className="flex max-w-xl flex-col gap-3 rounded-card bg-white p-5 shadow-card"
        >
          <h2 id="trash-title" className="font-bold text-navy">
            {copy.trashTitle}
          </h2>
          <p className="text-sm text-gray-600">{copy.trashIntro}</p>
          <label className="flex flex-col gap-1 text-sm text-navy">
            {copy.confirmTitleLabel(detail.title)}
            <input
              className={fieldClass}
              value={confirmTitle}
              autoComplete="off"
              onChange={(event) => setConfirmTitle(event.target.value)}
            />
          </label>
          <div className="flex gap-3">
            <button type="submit" className={dangerClass} disabled={busy}>
              {busy ? copy.working : copy.confirmTrash}
            </button>
            <button type="button" className={buttonClass} onClick={() => open(null)}>
              {copy.cancel}
            </button>
          </div>
        </form>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="rounded-[var(--radius-field)] bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {error}
        </p>
      ) : null}
      {status ? (
        <p role="status" className="text-sm text-navy">
          {status}
        </p>
      ) : null}
    </div>
  );
}
