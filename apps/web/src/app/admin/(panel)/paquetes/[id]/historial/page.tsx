import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ApiRoutes,
  packageDetailSchema,
  packageHistoryItemSchema,
  paginatedResponseSchema,
  type PackageHistoryItem,
} from '@atlas/shared';
import { AdminAlert, AdminPageHeader } from '@/components/admin/catalog/admin-page-header';
import { packageCopy } from '@/data/package-copy';
import { adminApiGet } from '@/lib/admin-api';
import { packageLoadError } from '@/lib/admin-errors';
import { formatDateTime } from '@/lib/format';

const copy = packageCopy.history;
const historySchema = paginatedResponseSchema(packageHistoryItemSchema);
const PAGE_SIZE = 20;

export const metadata: Metadata = { title: copy.metaTitle };

/** Valor de un campo para mostrarlo: texto tal cual, el resto como JSON corto. */
const show = (value: unknown): string => {
  if (value === null || value === undefined || value === '') return copy.emptyValue;
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return text.length > 200 ? `${text.slice(0, 200)}…` : text;
};

const actionLabel = (item: PackageHistoryItem): string => copy.actions[item.action] ?? item.action;

/** HU-CRU-52 · Historial del paquete, del más reciente al más antiguo. */
export default async function PackageHistoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pagina?: string | string[] }>;
}) {
  const id = encodeURIComponent((await params).id);
  const raw = (await searchParams).pagina;
  const page = Math.max(
    1,
    Number.parseInt(Array.isArray(raw) ? (raw[0] ?? '') : (raw ?? ''), 10) || 1,
  );
  let title: string = copy.eyebrow;
  let history: Awaited<ReturnType<typeof historySchema.parse>> | null = null;
  let message: string | null = null;
  try {
    const [detail, result] = await Promise.all([
      adminApiGet(`${ApiRoutes.adminPackages}/${id}`, packageDetailSchema),
      adminApiGet(
        `${ApiRoutes.adminPackages}/${id}/history?page=${page}&pageSize=${PAGE_SIZE}`,
        historySchema,
      ),
    ]);
    title = detail.title;
    history = result;
  } catch (error) {
    message = packageLoadError(error);
  }
  const base = `/admin/paquetes/${id}`;

  return (
    <section className="flex max-w-5xl flex-col gap-6">
      <AdminPageHeader eyebrow={copy.eyebrow} title={title} />
      <Link href={base} className="text-sm text-navy underline">
        {copy.back}
      </Link>
      {!history ? (
        <AdminAlert>{message}</AdminAlert>
      ) : history.data.length === 0 ? (
        <p className="rounded-card bg-white p-6 text-gray-600 shadow-card">{copy.empty}</p>
      ) : (
        <>
          <ol className="flex flex-col gap-3">
            {history.data.map((item) => (
              <li key={item.id} className="rounded-card bg-white p-5 shadow-card">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-bold text-navy">{actionLabel(item)}</p>
                  <p className="text-sm text-gray-600">
                    <span className="sr-only">{copy.columns.at}: </span>
                    {formatDateTime(item.at)}
                  </p>
                </div>
                <p className="text-sm text-gray-600">
                  {copy.columns.who}: {item.actorName ?? copy.system}
                </p>
                {item.reason ? (
                  <p className="text-sm text-navy">
                    {copy.columns.reason}: {item.reason}
                  </p>
                ) : null}
                {item.changes.length > 0 ? (
                  <details className="mt-2 text-sm">
                    <summary className="cursor-pointer text-navy underline">
                      {copy.changes(item.changes.length)}
                    </summary>
                    <table className="mt-2 w-full table-fixed text-left">
                      <thead className="text-xs text-gray-600">
                        <tr>
                          <th className="w-1/4 py-1 pr-2">{copy.columns.field}</th>
                          <th className="py-1 pr-2">{copy.before}</th>
                          <th className="py-1">{copy.after}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {item.changes.map((change) => (
                          <tr key={change.path} className="border-t border-gray-100 align-top">
                            <td className="break-words py-1 pr-2 font-mono text-xs">
                              {change.path}
                            </td>
                            <td className="break-words py-1 pr-2 text-gray-600">
                              {show(change.before)}
                            </td>
                            <td className="break-words py-1">{show(change.after)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                ) : null}
              </li>
            ))}
          </ol>
          <div className="flex gap-4 text-sm">
            {history.meta.page > 1 ? (
              <Link
                href={`${base}/historial?pagina=${history.meta.page - 1}`}
                className="text-navy underline"
              >
                {copy.next}
              </Link>
            ) : null}
            {history.meta.page < history.meta.totalPages ? (
              <Link
                href={`${base}/historial?pagina=${history.meta.page + 1}`}
                className="text-navy underline"
              >
                {copy.previous}
              </Link>
            ) : null}
          </div>
        </>
      )}
    </section>
  );
}
