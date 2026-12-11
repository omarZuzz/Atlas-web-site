'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiRoutes, notificationSchema } from '@atlas/shared';
import { notificationCopy as copy } from '@/data/notification-copy';
import { adminActionError } from '@/lib/admin-errors';
import { apiClient } from '@/lib/api-client';

/** HU-CRU-53 · criterio 2: abrir marca el aviso como leído y lleva a su destino. */
export function NotificationOpenButton({
  notificationId,
  title,
  href,
}: {
  notificationId: string;
  title: string;
  /** Destino del aviso (el paquete o la pantalla del tipo de cambio); null = solo marcar. */
  href: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function open() {
    setBusy(true);
    try {
      await apiClient.post(`${ApiRoutes.adminNotifications}/${notificationId}/read`, {
        schema: notificationSchema,
      });
      if (href) router.push(href);
      else router.refresh();
    } catch (caught) {
      window.alert(adminActionError(caught));
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={open}
      disabled={busy}
      aria-label={copy.openLabel(title)}
      className="rounded-[var(--radius-field)] border border-navy px-4 py-1.5 text-sm font-bold text-navy transition hover:bg-navy-50 disabled:opacity-60"
    >
      {busy ? copy.opening : copy.open}
    </button>
  );
}
