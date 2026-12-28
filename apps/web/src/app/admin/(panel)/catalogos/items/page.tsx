import type { Metadata } from 'next';
import {
  ApiRoutes,
  inclusionItemListResponseSchema,
  type InclusionItemListResponse,
} from '@atlas/shared';
import {
  AdminAlert,
  AdminLinkButton,
  AdminPageHeader,
} from '@/components/admin/catalog/admin-page-header';
import { CatalogFilters } from '@/components/admin/catalog/catalog-filters';
import { CatalogPagination } from '@/components/admin/catalog/catalog-pagination';
import { CatalogRowActions } from '@/components/admin/catalog/catalog-row-actions';
import { StatusBadge } from '@/components/admin/catalog/status-badge';
import { InclusionIcon } from '@/components/admin/inclusions/inclusion-icon';
import { catalogCopy, inclusionItemsCopy as copy } from '@/data/catalog-copy';
import { adminApiGet } from '@/lib/admin-api';
import { adminLoadError } from '@/lib/admin-errors';
import { parseCatalogQuery, toApiQuery, type CatalogSearchParams } from '@/lib/catalog-query';

export const metadata: Metadata = { title: copy.metaTitle };

const BASE = '/admin/catalogos/items';

/** HU-CRU-07 · Lista maestra de ítems "Incluye / No incluye". */
export default async function InclusionItemsPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const query = parseCatalogQuery(await searchParams);
  let result: InclusionItemListResponse | null = null;
  let message: string | null = null;
  try {
    result = await adminApiGet(
      `${ApiRoutes.adminInclusionItems}${toApiQuery(query)}`,
      inclusionItemListResponseSchema,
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
        action={<AdminLinkButton href={`${BASE}/nuevo`}>{copy.new}</AdminLinkButton>}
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
                    {copy.columns.icon}
                  </th>
                  <th scope="col" className="px-5 py-3">
                    {copy.columns.label}
                  </th>
                  <th scope="col" className="px-5 py-3">
                    {copy.columns.suggestedType}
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
                {result.data.map((item) => (
                  <tr key={item.id} className="border-b border-gray-200/60 last:border-0">
                    <td className="px-5 py-3 text-navy">
                      {item.icon ? (
                        <InclusionIcon name={item.icon} className="h-5 w-5" />
                      ) : (
                        <span className="text-gray-600">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3 font-bold text-navy">{item.label}</td>
                    <td className="px-5 py-3 text-gray-600">
                      {copy.suggestedTypes[item.suggestedType]}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge isActive={item.isActive} />
                    </td>
                    <td className="px-5 py-3">
                      <CatalogRowActions
                        name={item.label}
                        isActive={item.isActive}
                        apiPath={`${ApiRoutes.adminInclusionItems}/${item.id}`}
                        editHref={`${BASE}/${item.id}`}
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
