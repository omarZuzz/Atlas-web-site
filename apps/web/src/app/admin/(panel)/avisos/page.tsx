import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ApiRoutes,
  notificationListResponseSchema,
  type NotificationItem,
  type NotificationListResponse,
} from '@atlas/shared';
import { AdminAlert, AdminPageHeader } from '@/components/admin/catalog/admin-page-header';
import { NotificationOpenButton } from '@/components/admin/notification-open-button';
import { notificationCopy as copy } from '@/data/notification-copy';
import { adminApiGet } from '@/lib/admin-api';
import { packageLoadError } from '@/lib/admin-errors';
import { formatDateTime } from '@/lib/format';

export const metadata: Metadata = { title: copy.metaTitle };

const PAGE_SIZE = 20;

/** Destino de cada aviso: su paquete o, si es del dólar, la pantalla del tipo de cambio. */
const targetOf = (item: NotificationItem): string | null => {
  if (item.packageId) return `/admin/paquetes/${encodeURIComponent(item.packageId)}`;
  if (item.type === 'FX_STALE') return '/admin/configuracion/tipo-de-cambio';
  return null;
};

/** HU-CRU-53 · Bandeja de avisos de quien tiene la sesión: sin leer primero. */
export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string | string[] }>;
}) {
  const raw = (await searchParams).pagina;
  const page = Math.max(
    1,
    Number.parseInt(Array.isArray(raw) ? (raw[0] ?? '') : (raw ?? ''), 10) || 1,
  );
  let inbox: NotificationListResponse | null = null;
  let message: string | null = null;
  try {
    inbox = await adminApiGet(
      `${ApiRoutes.adminNotifications}?page=${page}&pageSize=${PAGE_SIZE}`,
      notificationListResponseSchema,
    );
  } catch (error) {
    message = packageLoadError(error);
  }

  return (
    <section className="flex max-w-4xl flex-col gap-6">
      <AdminPageHeader eyebrow={copy.eyebrow} title={copy.title} intro={copy.intro} />
      {!inbox ? (
        <AdminAlert>{message}</AdminAlert>
      ) : inbox.data.length === 0 ? (
        <p className="rounded-card bg-white p-6 text-gray-600 shadow-card">{copy.empty}</p>
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {inbox.data.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-card bg-white p-5 shadow-card"
              >
                <div className="flex max-w-2xl flex-col gap-1">
                  <p className="text-xs font-bold uppercase tracking-wide text-gold-deep">
                    {copy.types[item.type]}
                    {item.readAt === null ? (
                      <span className="ml-2 rounded-pill bg-navy px-2 py-0.5 text-[10px] text-white">
                        {copy.unread}
                      </span>
                    ) : null}
                  </p>
                  <p className={item.readAt === null ? 'font-bold text-navy' : 'text-navy'}>
                    {item.title}
                  </p>
                  {item.body ? <p className="text-sm text-gray-600">{item.body}</p> : null}
                  <p className="text-xs text-gray-600">{formatDateTime(item.createdAt)}</p>
                </div>
                <NotificationOpenButton
                  notificationId={item.id}
                  title={item.title}
                  href={targetOf(item)}
                />
              </li>
            ))}
          </ul>
          <div className="flex gap-4 text-sm">
            {inbox.meta.page > 1 ? (
              <Link
                href={`/admin/avisos?pagina=${inbox.meta.page - 1}`}
                className="text-navy underline"
              >
                {copy.next}
              </Link>
            ) : null}
            {inbox.meta.page < inbox.meta.totalPages ? (
              <Link
                href={`/admin/avisos?pagina=${inbox.meta.page + 1}`}
                className="text-navy underline"
              >
                {copy.previous}
              </Link>
            ) : null}
          </div>
        </>
      )}
    </section>
  );
}
