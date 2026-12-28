import type { Metadata } from 'next';
import { AdminPageHeader } from '@/components/admin/catalog/admin-page-header';
import { CruiseLineForm } from '@/components/admin/cruise-lines/cruise-line-form';
import { catalogCopy, cruiseLinesCopy as copy, policiesCopy } from '@/data/catalog-copy';

export const metadata: Metadata = { title: copy.newTitle };

export default function NewCruiseLinePage() {
  return (
    <section className="flex max-w-5xl flex-col gap-6">
      <AdminPageHeader eyebrow={catalogCopy.hub.eyebrow} title={copy.newTitle} />
      <CruiseLineForm />
      <p className="text-sm text-gray-600">{policiesCopy.saveLineFirst}</p>
    </section>
  );
}
