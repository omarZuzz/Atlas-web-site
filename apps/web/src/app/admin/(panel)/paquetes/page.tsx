import type { Metadata } from 'next';
import Link from 'next/link';
import { PackageDuplicateButton } from '@/components/admin/packages/package-duplicate-button';
import {
  EmptyTrashButton,
  PackageRestoreButton,
} from '@/components/admin/packages/package-trash-buttons';
import {
  ApiRoutes,
  catalogOptionsResponseSchema,
  packageListResponseSchema,
  type CatalogOption,
  type PackageListResponse,
} from '@atlas/shared';
import {
  AdminAlert,
  AdminLinkButton,
  AdminPageHeader,
} from '@/components/admin/catalog/admin-page-header';
import { Money } from '@/components/admin/money';
import { PackageListFilters } from '@/components/admin/packages/package-list-filters';
import { packageCopy as copy } from '@/data/package-copy';
import { catalogCopy } from '@/data/catalog-copy';
import { adminApiGet } from '@/lib/admin-api';
import { packageLoadError } from '@/lib/admin-errors';
import { getAdminSession } from '@/lib/admin-session';
import { getPublicExchangeRate } from '@/lib/exchange-rate';
import { formatCalendarDate, formatDateTime, formatShortDateTime } from '@/lib/format';
import {
  TAB_ORDER,
  TAB_PARAMS,
  packageListHref,
  parsePackageListQuery,
  toPackageListApiQuery,
  type PackageListSearchParams,
} from '@/lib/package-list-query';
import { can } from '@/lib/permissions';

export const metadata: Metadata = { title: copy.metaTitle };

const BASE = '/admin/paquetes';
const list = copy.list;
const pageLinkClass = 'rounded-[var(--radius-field)] px-3 py-1 text-navy hover:bg-white';

/** Opciones de un selector de filtro: si fallan, el filtro queda vacío y el listado sigue. */
const options = async (path: string): Promise<CatalogOption[]> =>
  adminApiGet(path, catalogOptionsResponseSchema).then(
    (result) => result.data,
    () => [],
  );

/** HU-CRU-24 · Listado de paquetes con pestañas, filtros en la URL y paginado de 20. */
export default async function PackagesPage({
  searchParams,
}: {
  searchParams: Promise<PackageListSearchParams>;
}) {
  const query = parsePackageListQuery(await searchParams);
  const [session, rate, cruiseLines, ships, regions, events] = await Promise.all([
    getAdminSession(),
    getPublicExchangeRate(),
    options(ApiRoutes.adminCruiseLineOptions),
    query.cruiseLineId
      ? options(
          `${ApiRoutes.adminShipOptions}?cruiseLineId=${encodeURIComponent(query.cruiseLineId)}`,
        )
      : Promise.resolve([]),
    options(ApiRoutes.adminRegionOptions),
    options(ApiRoutes.adminSpecialEventOptions),
  ]);
  let result: PackageListResponse | null = null;
  let message: string | null = null;
  try {
    result = await adminApiGet(
      `${ApiRoutes.adminPackages}${toPackageListApiQuery(query)}`,
      packageListResponseSchema,
    );
  } catch (error) {
    message = packageLoadError(error);
  }
  const href = (patch: Partial<typeof query>) => packageListHref(BASE, { ...query, ...patch });

  return (
    <section className="flex max-w-7xl flex-col gap-6">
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
      <PackageListFilters
        basePath={BASE}
        query={query}
        cruiseLines={cruiseLines}
        ships={ships}
        regions={regions}
        events={events}
      />
      {!result ? (
        <AdminAlert>{message}</AdminAlert>
      ) : (
        <>
          <nav aria-label={list.tabsLabel} className="flex flex-wrap gap-2">
            {TAB_ORDER.map((tab) => {
              const current = tab === query.tab;
              return (
                <Link
                  key={tab}
                  href={href({ tab, page: 1 })}
                  aria-current={current ? 'page' : undefined}
                  className={[
                    'rounded-pill px-4 py-1.5 text-sm font-bold',
                    current
                      ? 'bg-navy text-white'
                      : 'bg-white text-navy shadow-card hover:bg-navy-50',
                  ].join(' ')}
                >
                  {list.tabCount(list.tabs[TAB_PARAMS[tab]], result.counts[TAB_PARAMS[tab]])}
                </Link>
              );
            })}
          </nav>
          {query.tab === 'papelera' &&
          result.counts.TRASHED > 0 &&
          can(session, 'packages.purge') ? (
            <EmptyTrashButton />
          ) : null}
          {result.data.length === 0 ? (
            <p className="rounded-card bg-white p-6 text-gray-600 shadow-card">
              {result.counts.ALL + result.counts.TRASHED === 0 ? copy.empty : list.noMatches}
            </p>
          ) : (
            <>
              <div className="overflow-x-auto rounded-card bg-white shadow-card">
                <table className="w-full min-w-[1080px] text-left text-sm">
                  <thead className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-600">
                    <tr>
                      {(
                        [
                          'title',
                          'ship',
                          'status',
                          'price',
                          'nextDeparture',
                          'deadline',
                          'createdBy',
                          'updated',
                          'actions',
                        ] as const
                      ).map((column) => (
                        <th key={column} scope="col" className="px-4 py-3">
                          {copy.columns[column]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.data.map((item) => (
                      <tr key={item.id} className="border-b border-gray-200/60 last:border-0">
                        <td className="px-4 py-3">
                          <Link
                            href={`${BASE}/${item.id}`}
                            className="font-bold text-navy underline-offset-2 hover:underline"
                          >
                            {item.title}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {item.cruiseLineName} / {item.shipName}
                        </td>
                        <td className="px-4 py-3 text-gray-600">{copy.statuses[item.status]}</td>
                        <td className="px-4 py-3">
                          {item.minPriceUsd ? (
                            <Money usd={item.minPriceUsd} rate={rate} showNote={false} />
                          ) : (
                            <span className="text-gray-600">{list.noPrice}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {item.nextDepartureDate
                            ? formatCalendarDate(item.nextDepartureDate)
                            : list.noDate}
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {item.saleDeadlineAt ? (
                            <span className="inline-flex items-center gap-1">
                              {item.expiringSoon ? (
                                <span
                                  role="img"
                                  aria-label={list.expiringSoon}
                                  title={list.expiringSoon}
                                  className="font-bold text-danger"
                                >
                                  ⚠
                                </span>
                              ) : null}
                              {formatDateTime(item.saleDeadlineAt)}
                            </span>
                          ) : (
                            list.noDate
                          )}
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {item.createdByName ?? list.unknownUser}
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {formatDateTime(item.updatedAt)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-3">
                            {can(session, 'packages.edit') ? (
                              <Link
                                href={`${BASE}/${item.id}`}
                                aria-label={copy.edit(item.title)}
                                className="text-navy underline"
                              >
                                {catalogCopy.actions.edit}
                              </Link>
                            ) : null}
                            {can(session, 'packages.create') && item.status !== 'TRASHED' ? (
                              <PackageDuplicateButton packageId={item.id} title={item.title} />
                            ) : null}
                            {can(session, 'packages.trash') && item.status === 'TRASHED' ? (
                              <PackageRestoreButton
                                packageId={item.id}
                                title={item.title}
                                updatedAt={item.updatedAt}
                              />
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {rate ? (
                <p className="text-xs text-gray-600">
                  {list.rateNote(formatShortDateTime(rate.referenceAt))}
                </p>
              ) : null}
              <nav
                aria-label="Paginación"
                className="flex flex-wrap items-center justify-between gap-2 text-sm"
              >
                <p className="text-gray-600">
                  {catalogCopy.pagination.total(result.meta.totalItems)} ·{' '}
                  {catalogCopy.pagination.page(result.meta.page, result.meta.totalPages)}
                </p>
                <div className="flex gap-2">
                  {result.meta.page > 1 ? (
                    <Link href={href({ page: result.meta.page - 1 })} className={pageLinkClass}>
                      ← {catalogCopy.pagination.previous}
                    </Link>
                  ) : null}
                  {result.meta.page < result.meta.totalPages ? (
                    <Link href={href({ page: result.meta.page + 1 })} className={pageLinkClass}>
                      {catalogCopy.pagination.next} →
                    </Link>
                  ) : null}
                </div>
              </nav>
            </>
          )}
        </>
      )}
    </section>
  );
}
