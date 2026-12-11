import Link from 'next/link';
import type { AdminMeResponse } from '@atlas/shared';
import { sessionCopy } from '@/data/admin-auth-copy';
import { adminNav, layoutCopy } from '@/data/navigation';
import { notificationCopy } from '@/data/notification-copy';
import { can } from '@/lib/permissions';
import { LogoutButton } from './logout-button';

// TODO(TEC-03): reemplazar por el shell definitivo del panel (estilo de la referencia, con Atlas).
export function AdminSidebar({
  session,
  unreadCount,
}: {
  session: AdminMeResponse;
  /** HU-CRU-53 · criterio 1: avisos sin leer (la campana). */
  unreadCount: number;
}) {
  const { user } = session;
  const roles = user.roles.map((role) => sessionCopy.roleLabels[role]).join(' · ');

  return (
    <aside className="flex w-full shrink-0 flex-col bg-navy text-white md:min-h-dvh md:w-64">
      <div className="flex items-center justify-between gap-3 px-6 py-5">
        <span className="font-serif text-xl text-gold-bright">{layoutCopy.adminTitle}</span>
        <Link
          href="/admin/avisos"
          aria-label={notificationCopy.bellLabel(unreadCount)}
          className="flex items-center gap-2 rounded-pill bg-white/10 px-3 py-1 text-xs font-bold hover:bg-white/20"
        >
          <span aria-hidden="true">{notificationCopy.bell}</span>
          {unreadCount > 0 ? (
            <span aria-hidden="true" className="rounded-pill bg-gold-bright px-2 text-navy">
              {unreadCount}
            </span>
          ) : null}
        </Link>
      </div>
      <nav aria-label="Panel" className="flex flex-1 flex-col pb-6 text-sm">
        {adminNav
          .filter((item) => !item.roles || item.roles.some((role) => user.roles.includes(role)))
          .filter((item) => !item.permissions || can(session, ...item.permissions))
          .map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="flex items-center justify-between px-6 py-2 hover:bg-white/10"
            >
              {item.label}
              {item.soon ? (
                <span className="rounded-pill bg-white/10 px-2 text-[10px] uppercase">
                  {layoutCopy.soonBadge}
                </span>
              ) : null}
            </Link>
          ))}
      </nav>
      <div className="border-t border-white/10 px-3 py-4">
        <div className="px-3 pb-3">
          <p className="truncate text-sm font-bold">{user.name}</p>
          <p className="truncate text-xs text-white/60">{roles}</p>
        </div>
        <LogoutButton />
      </div>
    </aside>
  );
}
