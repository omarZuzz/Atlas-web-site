import type { Metadata } from 'next';
import { ApiRoutes, catalogOptionsResponseSchema, type CatalogOption } from '@atlas/shared';
import { AdminAlert, AdminPageHeader } from '@/components/admin/catalog/admin-page-header';
import { ShipForm } from '@/components/admin/ships/ship-form';
import { catalogCopy, shipsCopy as copy } from '@/data/catalog-copy';
import { adminApiGet } from '@/lib/admin-api';
import { adminLoadError } from '@/lib/admin-errors';

export const metadata: Metadata = { title: copy.newTitle };

export default async function NewShipPage() {
  let lines: CatalogOption[] | null = null;
  let message: string | null = null;
  try {
    lines = (await adminApiGet(ApiRoutes.adminCruiseLineOptions, catalogOptionsResponseSchema))
      .data;
  } catch (error) {
    message = adminLoadError(error);
  }

  return (
    <section className="flex max-w-5xl flex-col gap-6">
      <AdminPageHeader eyebrow={catalogCopy.hub.eyebrow} title={copy.newTitle} />
      {!lines ? (
        <AdminAlert>{message}</AdminAlert>
      ) : lines.length === 0 ? (
        <AdminAlert>{copy.noCruiseLines}</AdminAlert>
      ) : (
        <>
          <ShipForm cruiseLines={lines} />
          <p className="text-sm text-gray-600">{copy.cabinsAfterSave}</p>
        </>
      )}
    </section>
  );
}
