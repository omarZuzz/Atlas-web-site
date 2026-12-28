import type { Metadata } from 'next';
import { AdminPageHeader } from '@/components/admin/catalog/admin-page-header';
import { SpecialEventForm } from '@/components/admin/destinations/special-event-form';
import { catalogCopy, eventsCopy as copy } from '@/data/catalog-copy';

export const metadata: Metadata = { title: copy.newTitle };

export default function NewSpecialEventPage() {
  return (
    <section className="flex max-w-5xl flex-col gap-6">
      <AdminPageHeader eyebrow={catalogCopy.hub.eyebrow} title={copy.newTitle} />
      <SpecialEventForm />
    </section>
  );
}
