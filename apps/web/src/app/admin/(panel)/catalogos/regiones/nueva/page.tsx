import type { Metadata } from 'next';
import { AdminPageHeader } from '@/components/admin/catalog/admin-page-header';
import { RegionForm } from '@/components/admin/destinations/region-form';
import { catalogCopy, regionsCopy as copy } from '@/data/catalog-copy';

export const metadata: Metadata = { title: copy.newTitle };

export default function NewRegionPage() {
  return (
    <section className="flex max-w-5xl flex-col gap-6">
      <AdminPageHeader eyebrow={catalogCopy.hub.eyebrow} title={copy.newTitle} />
      <RegionForm />
    </section>
  );
}
