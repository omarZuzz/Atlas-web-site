'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiRoutes, packageDetailSchema, packagePurgeResultSchema } from '@atlas/shared';
import { packageCopy } from '@/data/package-copy';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient } from '@/lib/api-client';

const copy = packageCopy.lifecycle;

/** HU-CRU-28 · criterio 2: restaurar desde la fila de la papelera. */
export function PackageRestoreButton({
  packageId,
  title,
  updatedAt,
}: {
  packageId: string;
  title: string;
  updatedAt: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function restore() {
    setBusy(true);
    try {
      await apiClient.post(`${ApiRoutes.adminPackages}/${packageId}/restore`, {
        schema: packageDetailSchema,
        json: { updatedAt },
      });
      router.refresh();
    } catch (caught) {
      window.alert(adminActionError(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={restore}
      disabled={busy}
      aria-label={copy.restoreLabel(title)}
      className="text-navy underline disabled:opacity-60"
    >
      {busy ? copy.working : copy.restore}
    </button>
  );
}

/** HU-CRU-28 · criterio 3: vaciar la papelera (`packages.purge`), con confirmación irreversible. */
export function EmptyTrashButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  async function empty() {
    if (!window.confirm(copy.confirmEmptyTrash)) return;
    setBusy(true);
    setStatus(null);
    try {
      const result = await apiClient.post(ApiRoutes.adminPackageTrashEmpty, {
        schema: packagePurgeResultSchema,
      });
      setStatus(copy.emptied(result.purged, result.blocked));
      router.refresh();
    } catch (caught) {
      setStatus(adminActionError(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={empty}
        disabled={busy}
        className="rounded-[var(--radius-field)] bg-navy px-4 py-2 text-sm font-bold text-white transition hover:bg-navy-light disabled:opacity-60"
      >
        {busy ? copy.working : copy.emptyTrash}
      </button>
      {status ? (
        <p role="status" className="text-sm text-navy">
          {status}
        </p>
      ) : null}
    </div>
  );
}
