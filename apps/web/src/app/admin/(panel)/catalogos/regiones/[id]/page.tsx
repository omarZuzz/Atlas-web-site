import type { Metadata } from 'next';
import { ApiRoutes, regionSchema, type Region } from '@atlas/shared';
import { AdminAlert, AdminPageHeader } from '@/components/admin/catalog/admin-page-header';
import { RegionForm } from '@/components/admin/destinations/region-form';
import { catalogCopy, regionsCopy as copy } from '@/data/catalog-copy';
import { adminApiGet } from '@/lib/admin-api';
import { adminLoadError } from '@/lib/admin-errors';

export const metadata: Metadata = { title: copy.metaTitle };

export default async function EditRegionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let region: Region | null = null;
  let message: string | null = null;
  try {
    region = await adminApiGet(`${ApiRoutes.adminRegions}/${encodeURIComponent(id)}`, regionSchema);
  } catch (error) {
    message = adminLoadError(error);
  }

  return (
    <section className="flex max-w-5xl flex-col gap-6">
      <AdminPageHeader
        eyebrow={catalogCopy.hub.eyebrow}
        title={region ? copy.editTitle(region.name) : copy.title}
      />
      {region ? <RegionForm initial={region} /> : <AdminAlert>{message}</AdminAlert>}
    </section>
  );
}
