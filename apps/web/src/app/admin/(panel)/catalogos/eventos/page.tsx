import type { Metadata } from 'next';
import {
  ApiRoutes,
  specialEventListResponseSchema,
  type SpecialEventListResponse,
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
import { catalogCopy, eventsCopy as copy } from '@/data/catalog-copy';
import { adminApiGet } from '@/lib/admin-api';
import { adminLoadError } from '@/lib/admin-errors';
import { parseCatalogQuery, toApiQuery, type CatalogSearchParams } from '@/lib/catalog-query';
import { formatCalendarDate } from '@/lib/format';

export const metadata: Metadata = { title: copy.metaTitle };

const BASE = '/admin/catalogos/eventos';

const validity = (startsOn: string | null, endsOn: string | null): string =>
  startsOn || endsOn
    ? copy.validity(
        startsOn ? formatCalendarDate(startsOn) : null,
        endsOn ? formatCalendarDate(endsOn) : null,
      )
    : copy.noValidity;

/** HU-CRU-09 · Eventos especiales: listado con vigencia y aviso de vencidos. */
export default async function SpecialEventsPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const query = parseCatalogQuery(await searchParams);
  let result: SpecialEventListResponse | null = null;
  let message: string | null = null;
  try {
    result = await adminApiGet(
      `${ApiRoutes.adminSpecialEvents}${toApiQuery(query)}`,
      specialEventListResponseSchema,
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
                    {copy.columns.name}
                  </th>
                  <th scope="col" className="px-5 py-3">
                    {copy.columns.validity}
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
                {result.data.map((event) => (
                  <tr key={event.id} className="border-b border-gray-200/60 last:border-0">
                    <td className="px-5 py-3">
                      <span className="block font-bold text-navy">{event.name}</span>
                      <span className="text-xs text-gray-600">{event.slug}</span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-gray-600">
                      {validity(event.startsOn, event.endsOn)}
                    </td>
                    <td className="px-5 py-3">
                      <span className="flex flex-wrap gap-1">
                        <StatusBadge isActive={event.isActive} />
                        {event.isExpired ? (
                          <span className="rounded-pill bg-danger-soft px-2 py-0.5 text-xs font-bold text-danger">
                            {copy.expired}
                          </span>
                        ) : null}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <CatalogRowActions
                        name={event.name}
                        isActive={event.isActive}
                        apiPath={`${ApiRoutes.adminSpecialEvents}/${event.id}`}
                        editHref={`${BASE}/${event.id}`}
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
