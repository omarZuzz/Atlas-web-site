import type { Metadata } from 'next';
import { AdminPageHeader } from '@/components/admin/catalog/admin-page-header';
import { PortForm } from '@/components/admin/ports/port-form';
import { catalogCopy, portsCopy as copy } from '@/data/catalog-copy';

export const metadata: Metadata = { title: copy.newTitle };

export default function NewPortPage() {
  return (
    <section className="flex max-w-5xl flex-col gap-6">
      <AdminPageHeader eyebrow={catalogCopy.hub.eyebrow} title={copy.newTitle} />
      <PortForm />
    </section>
  );
}
