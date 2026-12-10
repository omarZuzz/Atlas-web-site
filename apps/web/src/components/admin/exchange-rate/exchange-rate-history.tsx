import Link from 'next/link';
import type { ExchangeRateHistoryResponse } from '@atlas/shared';
import { exchangeRateCopy, sourceLabel } from '@/data/exchange-rate-copy';
import { formatDate, formatDateTime, formatExchangeRate } from '@/lib/format';

const copy = exchangeRateCopy.history;

/** HU-CRU-40 · criterio 5: valores y errores de los últimos 90 días, paginados. */
export function ExchangeRateHistory({
  history,
  basePath,
}: {
  history: ExchangeRateHistoryResponse;
  basePath: string;
}) {
  const { data, meta } = history;
  const pageHref = (page: number) => (page <= 1 ? basePath : `${basePath}?pagina=${page}`);

  return (
    <section aria-labelledby="fx-history-title" className="flex flex-col gap-3">
      <header>
        <h2 id="fx-history-title" className="text-xl font-bold text-navy">
          {copy.title}
        </h2>
        <p className="text-sm text-gray-600">{copy.intro}</p>
      </header>

      {data.length === 0 ? (
        <p className="rounded-card bg-white p-6 text-gray-600 shadow-card">{copy.empty}</p>
      ) : (
        <div className="overflow-x-auto rounded-card bg-white shadow-card">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-600">
              <tr>
                <th scope="col" className="px-5 py-3">
                  {copy.columns.fetchedAt}
                </th>
                <th scope="col" className="px-5 py-3">
                  {copy.columns.observedAt}
                </th>
                <th scope="col" className="px-5 py-3">
                  {copy.columns.source}
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  {copy.columns.rate}
                </th>
                <th scope="col" className="px-5 py-3">
                  {copy.columns.status}
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((item) => (
                <tr key={item.id} className="border-b border-gray-200/60 last:border-0">
                  <td className="whitespace-nowrap px-5 py-3 text-navy">
                    {formatDateTime(item.fetchedAt)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-gray-600">
                    {item.observedAt ? formatDate(item.observedAt) : '—'}
                  </td>
                  <td className="px-5 py-3 text-gray-600">{sourceLabel(item.source)}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-right font-bold text-navy">
                    {item.rate ? formatExchangeRate(item.rate) : '—'}
                  </td>
                  <td className="px-5 py-3">
                    {item.isValid ? (
                      <span className="rounded-pill bg-navy-50 px-2.5 py-1 text-xs font-bold text-navy">
                        {copy.valid}
                      </span>
                    ) : (
                      <span className="flex flex-col gap-1">
                        <span className="w-fit rounded-pill bg-danger-soft px-2.5 py-1 text-xs font-bold text-danger">
                          {copy.invalid}
                        </span>
                        <span className="text-xs text-gray-600">{item.errorMessage}</span>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {meta.totalPages > 1 ? (
        <nav aria-label={copy.title} className="flex items-center justify-between text-sm">
          {meta.page > 1 ? (
            <Link
              href={pageHref(meta.page - 1)}
              className="font-bold text-gold-deep hover:underline"
            >
              ← {copy.previous}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-gray-600">{copy.page(meta.page, meta.totalPages)}</span>
          {meta.page < meta.totalPages ? (
            <Link
              href={pageHref(meta.page + 1)}
              className="font-bold text-gold-deep hover:underline"
            >
              {copy.next} →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </section>
  );
}
