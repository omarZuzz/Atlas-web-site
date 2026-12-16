import type { Metadata } from 'next';
import { AdminAlert, AdminPageHeader } from '@/components/admin/catalog/admin-page-header';
import { PackageImportPanel } from '@/components/admin/packages/package-import-panel';
import { packageImportCopy as copy } from '@/data/package-import-copy';
import { getAdminSession } from '@/lib/admin-session';
import { can } from '@/lib/permissions';

export const metadata: Metadata = { title: copy.metaTitle };

/** HU-CRU-54: importar cruceros desde la plantilla de Excel (D-87). */
export default async function ImportPackagesPage() {
  const session = await getAdminSession();
  return (
    <section className="flex max-w-6xl flex-col gap-6">
      <AdminPageHeader eyebrow={copy.eyebrow} title={copy.title} intro={copy.intro} />
      {can(session, 'packages.create') ? (
        <PackageImportPanel />
      ) : (
        <AdminAlert>{copy.forbidden}</AdminAlert>
      )}
    </section>
  );
}
