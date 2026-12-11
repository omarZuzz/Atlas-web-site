'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiRoutes, createdPackageSchema } from '@atlas/shared';
import { packageCopy } from '@/data/package-copy';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient } from '@/lib/api-client';

const copy = packageCopy.duplicate;

/** HU-CRU-26 · Duplica el paquete y abre la copia con el aviso de completar lo que falta. */
export function PackageDuplicateButton({
  packageId,
  title,
  variant = 'link',
}: {
  packageId: string;
  title: string;
  variant?: 'link' | 'button';
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function duplicate() {
    if (!window.confirm(copy.confirm(title))) return;
    setBusy(true);
    try {
      const created = await apiClient.post(`${ApiRoutes.adminPackages}/${packageId}/duplicate`, {
        schema: createdPackageSchema,
      });
      router.push(`/admin/paquetes/${created.id}?duplicado=1`);
    } catch (caught) {
      window.alert(adminActionError(caught));
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={duplicate}
      disabled={busy}
      aria-label={copy.label(title)}
      className={
        variant === 'button'
          ? 'rounded-[var(--radius-field)] border border-navy px-5 py-2 text-sm font-bold text-navy transition hover:bg-navy-50 disabled:opacity-60'
          : 'text-navy underline disabled:opacity-60'
      }
    >
      {busy ? copy.busy : copy.action}
    </button>
  );
}
