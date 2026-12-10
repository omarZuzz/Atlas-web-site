import type { Metadata } from 'next';
import {
  ApiRoutes,
  cruiseLineListResponseSchema,
  type CruiseLineListResponse,
} from '@atlas/shared';
import {
  AdminAlert,
  AdminLinkButton,
  AdminPageHeader,
} from '@/components/admin/catalog/admin-page-header';
import { CatalogFilters } from '@/components/admin/catalog/catalog-filters';
import { CatalogPagination } from '@/components/admin/catalog/catalog-pagination';
import { CatalogRowActions } from '@/components/admin/catalog/catalog-row-actions';
import { MediaThumb } from '@/components/admin/catalog/media-thumb';
import { StatusBadge } from '@/components/admin/catalog/status-badge';
import { catalogCopy, cruiseLinesCopy as copy } from '@/data/catalog-copy';
import { adminApiGet } from '@/lib/admin-api';
import { adminLoadError } from '@/lib/admin-errors';
import { parseCatalogQuery, toApiQuery, type CatalogSearchParams } from '@/lib/catalog-query';

export const metadata: Metadata = { title: copy.metaTitle };

const BASE = '/admin/catalogos/navieras';

/** HU-CRU-01 · Navieras: listado con logo, cantidad de barcos y acciones. */
export default async function CruiseLinesPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const query = parseCatalogQuery(await searchParams);
  let result: CruiseLineListResponse | null = null;
  let message: string | null = null;
  try {
    result = await adminApiGet(
      `${ApiRoutes.adminCruiseLines}${toApiQuery(query)}`,
      cruiseLineListResponseSchema,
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
        action={<AdminLinkButton href={`${BASE}/nueva`}>{copy.new}</AdminLinkButton>}
      />
      <CatalogFilters basePath={BASE} query={query} />
      {!result ? (
        <AdminAlert>{message}</AdminAlert>
      ) : result.data.length === 0 ? (
        <p className="rounded-card bg-white p-6 text-gray-600 shadow-card">{copy.empty}</p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-card bg-white shadow-card">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-600">
                <tr>
                  <th scope="col" className="px-5 py-3">
                    {copy.columns.logo}
                  </th>
                  <th scope="col" className="px-5 py-3">
                    {copy.columns.name}
                  </th>
                  <th scope="col" className="px-5 py-3 text-right">
                    {copy.columns.ships}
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
                {result.data.map((line) => (
                  <tr key={line.id} className="border-b border-gray-200/60 last:border-0">
                    <td className="px-5 py-2">
                      <MediaThumb media={line.logo} alt={copy.logoAlt(line.name)} />
                    </td>
                    <td className="px-5 py-3 font-bold text-navy">{line.name}</td>
                    <td className="px-5 py-3 text-right text-gray-600">{line.shipCount}</td>
                    <td className="px-5 py-3">
                      <StatusBadge isActive={line.isActive} />
                    </td>
                    <td className="px-5 py-3">
                      <CatalogRowActions
                        name={line.name}
                        isActive={line.isActive}
                        apiPath={`${ApiRoutes.adminCruiseLines}/${line.id}`}
                        editHref={`${BASE}/${line.id}`}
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
