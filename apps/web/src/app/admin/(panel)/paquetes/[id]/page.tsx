import type { Metadata } from 'next';
import {
  ApiRoutes,
  catalogOptionsResponseSchema,
  isExpiringSoon,
  packageDetailSchema,
  type CatalogOption,
  type PackageDetail,
} from '@atlas/shared';
import { AdminAlert, AdminPageHeader } from '@/components/admin/catalog/admin-page-header';
import { ExpiringSoonBadge } from '@/components/admin/packages/expiring-soon-badge';
import { PackageDuplicateButton } from '@/components/admin/packages/package-duplicate-button';
import { PackageEditor } from '@/components/admin/packages/package-editor';
import { PackageStatusActions } from '@/components/admin/packages/package-status-actions';
import { parseStep } from '@/components/admin/packages/package-steps';
import { packageCopy as copy } from '@/data/package-copy';
import { adminApiGet } from '@/lib/admin-api';
import { packageLoadError } from '@/lib/admin-errors';
import { getAdminSession } from '@/lib/admin-session';
import { getPublicExchangeRate } from '@/lib/exchange-rate';
import { formatDateTime } from '@/lib/format';
import { can } from '@/lib/permissions';

export const metadata: Metadata = { title: copy.metaTitle };

/** EP-CRU-02: formulario de 8 pasos del paquete (`?paso=N`). */
export default async function EditPackagePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ paso?: string | string[]; duplicado?: string | string[] }>;
}) {
  const id = encodeURIComponent((await params).id);
  const query = await searchParams;
  const step = parseStep(query.paso);
  const duplicated = query.duplicado === '1';
  const [session, rate] = await Promise.all([getAdminSession(), getPublicExchangeRate()]);
  let detail: PackageDetail | null = null;
  let cruiseLines: CatalogOption[] = [];
  let regions: CatalogOption[] = [];
  let events: CatalogOption[] = [];
  let message: string | null = null;
  try {
    const [detailResult, lineResult, regionResult, eventResult] = await Promise.all([
      adminApiGet(`${ApiRoutes.adminPackages}/${id}`, packageDetailSchema),
      adminApiGet(ApiRoutes.adminCruiseLineOptions, catalogOptionsResponseSchema),
      adminApiGet(ApiRoutes.adminRegionOptions, catalogOptionsResponseSchema),
      adminApiGet(ApiRoutes.adminSpecialEventOptions, catalogOptionsResponseSchema),
    ]);
    detail = detailResult;
    cruiseLines = lineResult.data;
    regions = regionResult.data;
    events = eventResult.data;
  } catch (error) {
    message = packageLoadError(error);
  }

  return (
    <section className="flex max-w-7xl flex-col gap-6">
      <AdminPageHeader
        eyebrow={detail ? `${copy.eyebrow} · ${copy.statuses[detail.status]}` : copy.eyebrow}
        title={detail ? detail.title : copy.title}
        action={
          detail && detail.status !== 'TRASHED' && can(session, 'packages.create') ? (
            <PackageDuplicateButton packageId={detail.id} title={detail.title} variant="button" />
          ) : undefined
        }
      />
      {detail?.saleDeadlineAt &&
      isExpiringSoon(
        { status: detail.status, saleDeadlineAt: new Date(detail.saleDeadlineAt) },
        new Date(),
      ) ? (
        <p
          role="status"
          className="flex flex-wrap items-center gap-2 rounded-card bg-white p-4 text-sm text-navy shadow-card"
        >
          <ExpiringSoonBadge />
          {copy.list.expiringSoonNotice(formatDateTime(detail.saleDeadlineAt))}
        </p>
      ) : null}
      {detail && duplicated ? (
        <p role="status" className="rounded-card bg-white p-4 text-sm text-navy shadow-card">
          {copy.duplicate.notice}
        </p>
      ) : null}
      {detail ? (
        <PackageStatusActions
          key={detail.updatedAt}
          detail={detail}
          canPublish={can(session, 'packages.publish')}
          canTrash={can(session, 'packages.trash')}
        />
      ) : null}
      {detail?.status === 'TRASHED' ? (
        <p role="status" className="rounded-card bg-white p-4 text-sm text-navy shadow-card">
          {copy.lifecycle.trashedNotice}
        </p>
      ) : detail && can(session, 'packages.edit') ? (
        <PackageEditor
          detail={detail}
          step={step}
          cruiseLines={cruiseLines}
          regions={regions}
          events={events}
          canCreatePort={can(session, 'catalogs.manage')}
          canPublish={can(session, 'packages.publish')}
          rate={rate}
        />
      ) : (
        <AdminAlert>{message ?? copy.forbidden}</AdminAlert>
      )}
    </section>
  );
}
