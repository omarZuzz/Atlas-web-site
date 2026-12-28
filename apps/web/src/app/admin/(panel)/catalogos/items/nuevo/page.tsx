import type { Metadata } from 'next';
import { AdminPageHeader } from '@/components/admin/catalog/admin-page-header';
import { InclusionItemForm } from '@/components/admin/inclusions/inclusion-item-form';
import { catalogCopy, inclusionItemsCopy as copy } from '@/data/catalog-copy';

export const metadata: Metadata = { title: copy.newTitle };

export default function NewInclusionItemPage() {
  return (
    <section className="flex max-w-5xl flex-col gap-6">
      <AdminPageHeader eyebrow={catalogCopy.hub.eyebrow} title={copy.newTitle} />
      <InclusionItemForm />
    </section>
  );
}
