import type { Metadata } from 'next';
import {
  ApiRoutes,
  cabinCategoryListResponseSchema,
  catalogOptionsResponseSchema,
  shipSchema,
  type CabinCategory,
  type CatalogOption,
  type Ship,
} from '@atlas/shared';
import { AdminAlert, AdminPageHeader } from '@/components/admin/catalog/admin-page-header';
import { CabinCategoriesEditor } from '@/components/admin/ships/cabin-categories-editor';
import { ShipForm } from '@/components/admin/ships/ship-form';
import { catalogCopy, shipsCopy as copy } from '@/data/catalog-copy';
import { adminApiGet } from '@/lib/admin-api';
import { adminLoadError } from '@/lib/admin-errors';

export const metadata: Metadata = { title: copy.metaTitle };

/** HU-CRU-02 y HU-CRU-03: ficha del barco con su galería y sus categorías de cabina. */
export default async function EditShipPage({ params }: { params: Promise<{ id: string }> }) {
  const id = encodeURIComponent((await params).id);
  let ship: Ship | null = null;
  let lines: CatalogOption[] = [];
  let cabins: CabinCategory[] = [];
  let message: string | null = null;
  try {
    const [shipResult, lineResult, cabinResult] = await Promise.all([
      adminApiGet(`${ApiRoutes.adminShips}/${id}`, shipSchema),
      adminApiGet(ApiRoutes.adminCruiseLineOptions, catalogOptionsResponseSchema),
      adminApiGet(
        `${ApiRoutes.adminShips}/${id}/cabin-categories`,
        cabinCategoryListResponseSchema,
      ),
    ]);
    ship = shipResult;
    lines = lineResult.data;
    cabins = cabinResult.data;
  } catch (error) {
    message = adminLoadError(error);
  }

  return (
    <section className="flex max-w-5xl flex-col gap-8">
      <AdminPageHeader
        eyebrow={catalogCopy.hub.eyebrow}
        title={ship ? copy.editTitle(ship.name) : copy.title}
      />
      {ship ? (
        <>
          <ShipForm initial={ship} cruiseLines={lines} />
          <CabinCategoriesEditor shipId={ship.id} categories={cabins} />
        </>
      ) : (
        <AdminAlert>{message}</AdminAlert>
      )}
    </section>
  );
}
