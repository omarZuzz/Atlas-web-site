import type { Metadata } from 'next';
import {
  ApiRoutes,
  PAGINATION_MAX_PAGE_SIZE,
  regionListResponseSchema,
  type RegionListResponse,
} from '@atlas/shared';
import {
  AdminAlert,
  AdminLinkButton,
  AdminPageHeader,
} from '@/components/admin/catalog/admin-page-header';
import { SortableList } from '@/components/admin/catalog/sortable-list';
import { catalogCopy, regionsCopy } from '@/data/catalog-copy';
import { adminApiGet } from '@/lib/admin-api';
import { adminLoadError } from '@/lib/admin-errors';

const copy = catalogCopy.order;

export const metadata: Metadata = { title: copy.title };

/** HU-CRU-09: orden de las regiones por arrastre (todas, activas e inactivas). */
export default async function RegionOrderPage() {
  let result: RegionListResponse | null = null;
  let message: string | null = null;
  try {
    result = await adminApiGet(
      `${ApiRoutes.adminRegions}?page=1&pageSize=${PAGINATION_MAX_PAGE_SIZE}&status=all`,
      regionListResponseSchema,
    );
  } catch (error) {
    message = adminLoadError(error);
  }

  return (
    <section className="flex max-w-3xl flex-col gap-6">
      <AdminPageHeader
        eyebrow={regionsCopy.title}
        title={copy.title}
        intro={copy.intro}
        action={
          <AdminLinkButton href="/admin/catalogos/regiones" variant="secondary">
            {copy.back}
          </AdminLinkButton>
        }
      />
      {result ? (
        <SortableList
          apiPath={ApiRoutes.adminRegionOrder}
          initial={result.data.map(({ id, name, isActive }) => ({ id, name, isActive }))}
        />
      ) : (
        <AdminAlert>{message}</AdminAlert>
      )}
    </section>
  );
}
