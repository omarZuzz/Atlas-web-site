import type { Metadata } from 'next';
import Link from 'next/link';
import { ApiRoutes, packageListResponseSchema, type PackageListResponse } from '@atlas/shared';
import {
  AdminAlert,
  AdminLinkButton,
  AdminPageHeader,
} from '@/components/admin/catalog/admin-page-header';
import { CatalogPagination } from '@/components/admin/catalog/catalog-pagination';
import { packageCopy as copy } from '@/data/package-copy';
import { adminApiGet } from '@/lib/admin-api';
import { packageLoadError } from '@/lib/admin-errors';
import { getAdminSession } from '@/lib/admin-session';
import { parseCatalogQuery, toApiQuery, type CatalogSearchParams } from '@/lib/catalog-query';
import { formatDateTime } from '@/lib/format';
import { can } from '@/lib/permissions';

export const metadata: Metadata = { title: copy.metaTitle };

const BASE = '/admin/paquetes';

/** EP-CRU-02: listado simple de paquetes (el listado con filtros llega con EP-CRU-04). */
export default async function PackagesPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const query = parseCatalogQuery(await searchParams);
  const session = await getAdminSession();
  let result: PackageListResponse | null = null;
  let message: string | null = null;
  try {
    result = await adminApiGet(
      `${ApiRoutes.adminPackages}${toApiQuery(query)}`,
      packageListResponseSchema,
    );
  } catch (error) {
    message = packageLoadError(error);
  }

  return (
    <section className="flex max-w-6xl flex-col gap-6">
      <AdminPageHeader
        eyebrow={copy.eyebrow}
        title={copy.title}
        intro={copy.intro}
        action={
          can(session, 'packages.create') ? (
            <AdminLinkButton href={`${BASE}/nuevo`}>{copy.new}</AdminLinkButton>
          ) : null
        }
      />
      {!result ? (
        <AdminAlert>{message}</AdminAlert>
      ) : result.data.length === 0 ? (
        <p className="rounded-card bg-white p-6 text-gray-600 shadow-card">{copy.empty}</p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-card bg-white shadow-card">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-600">
                <tr>
                  <th scope="col" className="px-5 py-3">
                    {copy.columns.title}
                  </th>
                  <th scope="col" className="px-5 py-3">
                    {copy.columns.ship}
                  </th>
                  <th scope="col" className="px-5 py-3">
                    {copy.columns.status}
                  </th>
                  <th scope="col" className="px-5 py-3">
                    {copy.columns.updated}
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((item) => (
                  <tr key={item.id} className="border-b border-gray-200/60 last:border-0">
                    <td className="px-5 py-3">
                      <Link
                        href={`${BASE}/${item.id}`}
                        aria-label={copy.edit(item.title)}
                        className="font-bold text-navy underline-offset-2 hover:underline"
                      >
                        {item.title}
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-gray-600">
                      {item.shipName} · {item.cruiseLineName}
                    </td>
                    <td className="px-5 py-3 text-gray-600">{copy.statuses[item.status]}</td>
                    <td className="px-5 py-3 text-gray-600">{formatDateTime(item.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <CatalogPagination basePath={BASE} query={query} meta={result.meta} />
        </>
      )}
    </section>
  );
}
