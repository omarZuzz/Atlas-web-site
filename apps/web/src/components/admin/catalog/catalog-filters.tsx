import Link from 'next/link';
import { catalogCopy } from '@/data/catalog-copy';
import { STATUS_PARAMS, type CatalogQuery } from '@/lib/catalog-query';

const copy = catalogCopy.filters;

/** Buscador y filtro de estado de un listado. Funciona sin JavaScript (formulario GET). */
export function CatalogFilters({ basePath, query }: { basePath: string; query: CatalogQuery }) {
  return (
    <form
      method="get"
      action={basePath}
      role="search"
      className="flex flex-wrap items-end gap-3 rounded-card bg-white p-4 shadow-card"
    >
      <label className="flex min-w-56 flex-1 flex-col gap-1 text-xs font-bold text-navy-light">
        {copy.searchLabel}
        <input
          type="search"
          name="q"
          defaultValue={query.search}
          placeholder={copy.searchPlaceholder}
          maxLength={100}
          className="rounded-[var(--radius-field)] border border-gray-200 bg-bg-soft px-3 py-2 text-sm font-normal text-navy outline-none focus:border-navy focus:bg-white"
        />
      </label>
      <label className="flex flex-col gap-1 text-xs font-bold text-navy-light">
        {copy.statusLabel}
        <select
          name="estado"
          defaultValue={query.status}
          className="rounded-[var(--radius-field)] border border-gray-200 bg-bg-soft px-3 py-2 text-sm font-normal text-navy outline-none focus:border-navy"
        >
          {(Object.keys(STATUS_PARAMS) as (keyof typeof STATUS_PARAMS)[]).map((status) => (
            <option key={status} value={status}>
              {copy.statuses[status]}
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className="rounded-[var(--radius-field)] bg-navy px-4 py-2 text-sm font-bold text-white hover:bg-navy-light"
      >
        {copy.submit}
      </button>
      {query.search || query.status !== 'todos' ? (
        <Link href={basePath} className="px-2 py-2 text-sm text-navy underline">
          {copy.clear}
        </Link>
      ) : null}
    </form>
  );
}
