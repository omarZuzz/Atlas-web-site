import type { Metadata } from 'next';
import { ApiRoutes, specialEventSchema, type SpecialEvent } from '@atlas/shared';
import { AdminAlert, AdminPageHeader } from '@/components/admin/catalog/admin-page-header';
import { SpecialEventForm } from '@/components/admin/destinations/special-event-form';
import { catalogCopy, eventsCopy as copy } from '@/data/catalog-copy';
import { adminApiGet } from '@/lib/admin-api';
import { adminLoadError } from '@/lib/admin-errors';

export const metadata: Metadata = { title: copy.metaTitle };

export default async function EditSpecialEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let event: SpecialEvent | null = null;
  let message: string | null = null;
  try {
    event = await adminApiGet(
      `${ApiRoutes.adminSpecialEvents}/${encodeURIComponent(id)}`,
      specialEventSchema,
    );
  } catch (error) {
    message = adminLoadError(error);
  }

  return (
    <section className="flex max-w-5xl flex-col gap-6">
      <AdminPageHeader
        eyebrow={catalogCopy.hub.eyebrow}
        title={event ? copy.editTitle(event.name) : copy.title}
      />
      {event ? <SpecialEventForm initial={event} /> : <AdminAlert>{message}</AdminAlert>}
    </section>
  );
}
