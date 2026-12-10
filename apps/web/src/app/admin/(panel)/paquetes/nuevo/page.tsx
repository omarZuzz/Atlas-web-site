import type { Metadata } from 'next';
import { ApiRoutes, catalogOptionsResponseSchema, type CatalogOption } from '@atlas/shared';
import { AdminAlert, AdminPageHeader } from '@/components/admin/catalog/admin-page-header';
import { CreatePackageForm } from '@/components/admin/packages/create-package-form';
import { packageCopy as copy } from '@/data/package-copy';
import { adminApiGet } from '@/lib/admin-api';
import { packageLoadError } from '@/lib/admin-errors';
import { getAdminSession } from '@/lib/admin-session';
import { can } from '@/lib/permissions';

export const metadata: Metadata = { title: copy.newTitle };

/** HU-CRU-10: crear el paquete como borrador (Inactivo). */
export default async function NewPackagePage() {
  const session = await getAdminSession();
  let ships: CatalogOption[] | null = null;
  let regions: CatalogOption[] = [];
  let message: string | null = null;
  try {
    const [shipResult, regionResult] = await Promise.all([
      adminApiGet(ApiRoutes.adminShipOptions, catalogOptionsResponseSchema),
      adminApiGet(ApiRoutes.adminRegionOptions, catalogOptionsResponseSchema),
    ]);
    ships = shipResult.data;
    regions = regionResult.data;
  } catch (error) {
    message = packageLoadError(error);
  }

  return (
    <section className="flex max-w-3xl flex-col gap-6">
      <AdminPageHeader eyebrow={copy.eyebrow} title={copy.newTitle} intro={copy.newIntro} />
      {ships && can(session, 'packages.create') ? (
        <CreatePackageForm
          ships={ships}
          regions={regions}
          canCreatePort={can(session, 'catalogs.manage')}
        />
      ) : (
        <AdminAlert>{message ?? copy.forbidden}</AdminAlert>
      )}
    </section>
  );
}
