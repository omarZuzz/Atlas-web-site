import type { Metadata } from 'next';
import { ApiRoutes, inclusionItemSchema, type InclusionItem } from '@atlas/shared';
import { AdminAlert, AdminPageHeader } from '@/components/admin/catalog/admin-page-header';
import { InclusionItemForm } from '@/components/admin/inclusions/inclusion-item-form';
import { catalogCopy, inclusionItemsCopy as copy } from '@/data/catalog-copy';
import { adminApiGet } from '@/lib/admin-api';
import { adminLoadError } from '@/lib/admin-errors';

export const metadata: Metadata = { title: copy.metaTitle };

export default async function EditInclusionItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const id = encodeURIComponent((await params).id);
  let item: InclusionItem | null = null;
  let message: string | null = null;
  try {
    item = await adminApiGet(`${ApiRoutes.adminInclusionItems}/${id}`, inclusionItemSchema);
  } catch (error) {
    message = adminLoadError(error);
  }

  return (
    <section className="flex max-w-5xl flex-col gap-6">
      <AdminPageHeader
        eyebrow={catalogCopy.hub.eyebrow}
        title={item ? copy.editTitle(item.label) : copy.title}
      />
      {item ? <InclusionItemForm initial={item} /> : <AdminAlert>{message}</AdminAlert>}
    </section>
  );
}
