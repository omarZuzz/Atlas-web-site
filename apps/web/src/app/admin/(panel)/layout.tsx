import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { ApiRoutes, notificationUnreadCountSchema } from '@atlas/shared';
import { AdminSidebar } from '@/components/admin/admin-sidebar';
import { adminApiGet } from '@/lib/admin-api';
import { getAdminSession } from '@/lib/admin-session';
import { changePasswordUrl, REQUEST_PATH_HEADER } from '@/lib/safe-redirect';

/**
 * Layout del panel (todas las rutas /admin salvo login y recuperación).
 * HU-AUT-02: si la API no reconoce la sesión (venció o se cerró), vuelve al login
 * recordando la URL pedida.
 */
export default async function AdminPanelLayout({ children }: { children: ReactNode }) {
  const session = await getAdminSession();
  if (!session) {
    const path = (await headers()).get(REQUEST_PATH_HEADER);
    redirect(path ? `/admin/login?next=${encodeURIComponent(path)}` : '/admin/login');
  }
  // HU-PWD-02 · criterio 2: con la contraseña inicial no se navega el panel hasta cambiarla.
  if (session.mustChangePassword) {
    redirect(changePasswordUrl((await headers()).get(REQUEST_PATH_HEADER) ?? ''));
  }

  // HU-CRU-53 · criterio 1: la campana no bloquea el panel si la API no responde.
  const unreadCount = await adminApiGet(
    ApiRoutes.adminNotificationsUnreadCount,
    notificationUnreadCountSchema,
  ).then(
    (result) => result.unreadCount,
    () => 0,
  );

  return (
    <div className="flex flex-col md:flex-row">
      <AdminSidebar session={session} unreadCount={unreadCount} />
      <main className="flex-1 px-4 py-8 md:px-10">{children}</main>
    </div>
  );
}
