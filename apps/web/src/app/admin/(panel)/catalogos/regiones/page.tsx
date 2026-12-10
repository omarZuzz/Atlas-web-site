import type { Metadata } from 'next';
import { ApiRoutes, regionListResponseSchema, type RegionListResponse } from '@atlas/shared';
import {
  AdminAlert,
  AdminLinkButton,
  AdminPageHeader,
} from '@/components/admin/catalog/admin-page-header';
import { CatalogFilters } from '@/components/admin/catalog/catalog-filters';
import { CatalogPagination } from '@/components/admin/catalog/catalog-pagination';
import { CatalogRowActions } from '@/components/admin/catalog/catalog-row-actions';
import { StatusBadge } from '@/components/admin/catalog/status-badge';
import { catalogCopy, regionsCopy as copy } from '@/data/catalog-copy';
import { adminApiGet } from '@/lib/admin-api';
import { adminLoadError } from '@/lib/admin-errors';
import { parseCatalogQuery, toApiQuery, type CatalogSearchParams } from '@/lib/catalog-query';

export const metadata: Metadata = { title: copy.metaTitle };

const BASE = '/admin/catalogos/regiones';

/** HU-CRU-09 · Regiones: listado con búsqueda, filtro de estado y acciones. */
export default async function RegionsPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const query = parseCatalogQuery(await searchParams);
  let result: RegionListResponse | null = null;
  let message: string | null = null;
  try {
    result = await adminApiGet(
      `${ApiRoutes.adminRegions}${toApiQuery(query)}`,
      regionListResponseSchema,
    );
  } catch (error) {
    message = adminLoadError(error);
  }

  return (
    <section className="flex max-w-5xl flex-col gap-6">
      <AdminPageHeader
        eyebrow={catalogCopy.hub.eyebrow}
        title={copy.title}
        intro={copy.intro}
        action={
          <div className="flex gap-2">
            <AdminLinkButton href={`${BASE}/orden`} variant="secondary">
              {copy.reorder}
            </AdminLinkButton>
            <AdminLinkButton href={`${BASE}/nueva`}>{copy.new}</AdminLinkButton>
          </div>
        }
      />
      <CatalogFilters basePath={BASE} query={query} />
      {!result ? (
        <AdminAlert>{message}</AdminAlert>
      ) : result.data.length === 0 ? (
        <p className="rounded-card bg-white p-6 text-gray-600 shadow-card">{copy.empty}</p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-card bg-white shadow-card">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-600">
                <tr>
                  <th scope="col" className="px-5 py-3">
                    {copy.columns.name}
                  </th>
                  <th scope="col" className="px-5 py-3">
                    {copy.columns.slug}
                  </th>
                  <th scope="col" className="px-5 py-3">
                    {copy.columns.status}
                  </th>
                  <th scope="col" className="px-5 py-3 text-right">
                    {catalogCopy.actions.column}
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((region) => (
                  <tr key={region.id} className="border-b border-gray-200/60 last:border-0">
                    <td className="px-5 py-3 font-bold text-navy">{region.name}</td>
                    <td className="px-5 py-3 text-gray-600">{region.slug}</td>
                    <td className="px-5 py-3">
                      <StatusBadge isActive={region.isActive} />
                    </td>
                    <td className="px-5 py-3">
                      <CatalogRowActions
                        name={region.name}
                        isActive={region.isActive}
                        apiPath={`${ApiRoutes.adminRegions}/${region.id}`}
                        editHref={`${BASE}/${region.id}`}
                      />
                    </td>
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
