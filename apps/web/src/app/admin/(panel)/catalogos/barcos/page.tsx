import type { Metadata } from 'next';
import { ApiRoutes, shipListResponseSchema, type ShipListResponse } from '@atlas/shared';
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
import { catalogCopy, shipsCopy as copy } from '@/data/catalog-copy';
import { adminApiGet } from '@/lib/admin-api';
import { adminLoadError } from '@/lib/admin-errors';
import { parseCatalogQuery, toApiQuery, type CatalogSearchParams } from '@/lib/catalog-query';

export const metadata: Metadata = { title: copy.metaTitle };

const BASE = '/admin/catalogos/barcos';

/** HU-CRU-02 · Barcos: listado con portada, naviera, ratio y categorías activas. */
export default async function ShipsPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const query = parseCatalogQuery(await searchParams);
  let result: ShipListResponse | null = null;
  let message: string | null = null;
  try {
    result = await adminApiGet(
      `${ApiRoutes.adminShips}${toApiQuery(query)}`,
      shipListResponseSchema,
    );
  } catch (error) {
    message = adminLoadError(error);
  }

  return (
    <section className="flex max-w-6xl flex-col gap-6">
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
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-600">
                <tr>
                  <th scope="col" className="px-5 py-3">
                    {copy.columns.cover}
                  </th>
                  <th scope="col" className="px-5 py-3">
                    {copy.columns.name}
                  </th>
                  <th scope="col" className="px-5 py-3">
                    {copy.columns.cruiseLine}
                  </th>
                  <th scope="col" className="px-5 py-3">
                    {copy.columns.cruiseType}
                  </th>
                  <th scope="col" className="px-5 py-3 text-right">
                    {copy.columns.ratio}
                  </th>
                  <th scope="col" className="px-5 py-3 text-right">
                    {copy.columns.cabins}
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
                {result.data.map((ship) => (
                  <tr key={ship.id} className="border-b border-gray-200/60 last:border-0">
                    <td className="px-5 py-2">
                      <MediaThumb media={ship.cover} alt={copy.coverAlt(ship.name)} />
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-bold text-navy">{ship.name}</p>
                      {ship.activeCabinCategoryCount === 0 ? (
                        <p className="text-xs text-gray-600">{copy.notSelectable}</p>
                      ) : null}
                    </td>
                    <td className="px-5 py-3 text-gray-600">
                      {ship.cruiseLine.name}
                      {ship.cruiseLine.isActive ? '' : ` ${copy.inactiveLine}`}
                    </td>
                    <td className="px-5 py-3 text-gray-600">
                      {copy.cruiseType.options[ship.cruiseType]}
                    </td>
                    <td className="px-5 py-3 text-right text-gray-600">
                      {copy.ratio(ship.spaceRatio)}
                    </td>
                    <td className="px-5 py-3 text-right text-gray-600">
                      {ship.activeCabinCategoryCount}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge isActive={ship.isActive} />
                    </td>
                    <td className="px-5 py-3">
                      <CatalogRowActions
                        name={ship.name}
                        isActive={ship.isActive}
                        apiPath={`${ApiRoutes.adminShips}/${ship.id}`}
                        editHref={`${BASE}/${ship.id}`}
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
