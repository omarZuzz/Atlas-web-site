import type { Metadata } from 'next';
import { ApiRoutes, portSchema, type Port } from '@atlas/shared';
import { AdminAlert, AdminPageHeader } from '@/components/admin/catalog/admin-page-header';
import { PortForm } from '@/components/admin/ports/port-form';
import { catalogCopy, portsCopy as copy } from '@/data/catalog-copy';
import { adminApiGet } from '@/lib/admin-api';
import { adminLoadError } from '@/lib/admin-errors';

export const metadata: Metadata = { title: copy.metaTitle };

export default async function EditPortPage({ params }: { params: Promise<{ id: string }> }) {
  const id = encodeURIComponent((await params).id);
  let port: Port | null = null;
  let message: string | null = null;
  try {
    port = await adminApiGet(`${ApiRoutes.adminPorts}/${id}`, portSchema);
  } catch (error) {
    message = adminLoadError(error);
  }

  return (
    <section className="flex max-w-5xl flex-col gap-6">
      <AdminPageHeader
        eyebrow={catalogCopy.hub.eyebrow}
        title={port ? copy.editTitle(port.name) : copy.title}
      />
      {port ? <PortForm initial={port} /> : <AdminAlert>{message}</AdminAlert>}
    </section>
  );
}
