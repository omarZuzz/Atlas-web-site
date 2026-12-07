import type { ReactNode } from 'react';
import { AdminSidebar } from '@/components/admin/admin-sidebar';

/** Layout del panel (todas las rutas /admin salvo /admin/login). */
export default function AdminPanelLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col md:flex-row">
      <AdminSidebar />
      <main className="flex-1 px-4 py-8 md:px-10">{children}</main>
    </div>
  );
}
