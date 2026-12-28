import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ApiRoutes,
  bookingRequestListResponseSchema,
  type BookingRequestListResponse,
  type BookingRequestStatus,
} from '@atlas/shared';
import { BookingRequestViewButton } from '@/components/admin/booking-requests/booking-request-view-button';
import { AdminAlert, AdminPageHeader } from '@/components/admin/catalog/admin-page-header';
import { bookingAdminCopy as copy, passengersLabel } from '@/data/booking-request-copy';
import { adminApiGet } from '@/lib/admin-api';
import { adminLoadError } from '@/lib/admin-errors';
import { getAdminSession } from '@/lib/admin-session';
import {
  BOOKING_TABS,
  bookingListHref,
  bookingTabParam,
  parseBookingListQuery,
  toBookingListApiQuery,
  type BookingListSearchParams,
} from '@/lib/booking-request-query';
import { formatCalendarDate, formatDateTime } from '@/lib/format';
import { can } from '@/lib/permissions';

export const metadata: Metadata = { title: copy.metaTitle };

const BASE = '/admin/pre-reservas';
const PAGE_SIZE = 20;

const STATUS_BADGE: Record<BookingRequestStatus, string> = {
  NEW: 'bg-navy-50 text-navy-light',
  CONTACTED: 'bg-gold-bright/30 text-gold-deep',
  CLOSED: 'bg-online/20 text-navy',
  DISCARDED: 'bg-gray-200 text-gray-600',
};

/** D-93 · Bandeja de solicitudes de pre-reserva: pestañas por estado, búsqueda y "Ver solicitud". */
export default async function BookingRequestsPage({
  searchParams,
}: {
  searchParams: Promise<BookingListSearchParams>;
}) {
  const query = parseBookingListQuery(await searchParams);
  const session = await getAdminSession();
  let result: BookingRequestListResponse | null = null;
  let message: string | null = null;
  try {
    result = await adminApiGet(
      `${ApiRoutes.adminBookingRequests}${toBookingListApiQuery(query, PAGE_SIZE)}`,
      bookingRequestListResponseSchema,
    );
  } catch (error) {
    message = adminLoadError(error);
  }
  const href = (patch: Partial<typeof query>) => bookingListHref(BASE, { ...query, ...patch });
  const canManage = can(session, 'bookings.manage');

  return (
    <section className="flex max-w-7xl flex-col gap-6">
      <AdminPageHeader eyebrow={copy.eyebrow} title={copy.title} intro={copy.intro} />
      {!result ? (
        <AdminAlert>{message}</AdminAlert>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <nav aria-label={copy.tabsLabel} className="flex flex-wrap gap-2">
              {BOOKING_TABS.map((tab) => {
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
                    {copy.tabCount(copy.tabs[tab], result.counts[tab])}
                  </Link>
                );
              })}
            </nav>
            <form action={BASE} className="flex w-full max-w-md items-end gap-2">
              {query.tab !== 'ALL' && (
                <input type="hidden" name="estado" value={bookingTabParam(query.tab)} />
              )}
              <label className="flex flex-1 flex-col gap-1 text-xs font-bold uppercase tracking-wide text-navy">
                {copy.search}
                <input
                  type="search"
                  name="buscar"
                  defaultValue={query.search}
                  placeholder={copy.searchPlaceholder}
                  maxLength={100}
                  className="h-10 rounded-[var(--radius-field)] border border-gray-200 bg-white px-3 text-sm font-normal normal-case tracking-normal"
                />
              </label>
              <button
                type="submit"
                className="h-10 rounded-[var(--radius-field)] bg-navy px-4 text-sm font-bold text-white"
              >
                {copy.searchSubmit}
              </button>
              {query.search && (
                <Link
                  href={href({ search: '', page: 1 })}
                  className="h-10 content-center px-2 text-sm text-navy underline"
                >
                  {copy.clearSearch}
                </Link>
              )}
            </form>
          </div>

          {result.data.length === 0 ? (
            <p className="rounded-card bg-white p-6 text-gray-600 shadow-card">
              {result.counts.ALL === 0 && !query.search ? copy.empty : copy.noMatches}
            </p>
          ) : (
            <>
              <div className="overflow-x-auto rounded-card bg-white shadow-card">
                <table className="w-full min-w-[1000px] text-left text-sm">
                  <thead className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-600">
                    <tr>
                      {(
                        [
                          'date',
                          'name',
                          'contact',
                          'package',
                          'detail',
                          'status',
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
                      <tr
                        key={item.id}
                        className="border-b border-gray-200/60 align-top last:border-0"
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                          {formatDateTime(item.createdAt)}
                        </td>
                        <td className="px-4 py-3 font-bold text-navy">{item.fullName}</td>
                        <td className="px-4 py-3">
                          <a href={`mailto:${item.email}`} className="block text-navy underline">
                            {item.email}
                          </a>
                          <a
                            href={`tel:${item.phone.replace(/[^\d+]/g, '')}`}
                            className="block text-navy underline"
                          >
                            {item.phone}
                          </a>
                        </td>
                        <td className="max-w-[16rem] px-4 py-3 text-navy">{item.packageTitle}</td>
                        <td className="max-w-[16rem] px-4 py-3 text-gray-600">
                          {copy.detailSummary(
                            formatCalendarDate(item.departureDate),
                            item.cabinName,
                            passengersLabel(item.adults, item.minors),
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-pill px-2.5 py-0.5 text-xs font-bold ${STATUS_BADGE[item.status]}`}
                          >
                            {copy.statuses[item.status]}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <BookingRequestViewButton request={item} canManage={canManage} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {result.meta.totalPages > 1 && (
                <nav className="flex items-center gap-4 text-sm text-navy">
                  {result.meta.page > 1 && (
                    <Link href={href({ page: result.meta.page - 1 })} className="underline">
                      {copy.previous}
                    </Link>
                  )}
                  <span>{copy.page(result.meta.page, result.meta.totalPages)}</span>
                  {result.meta.page < result.meta.totalPages && (
                    <Link href={href({ page: result.meta.page + 1 })} className="underline">
                      {copy.next}
                    </Link>
                  )}
                </nav>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
