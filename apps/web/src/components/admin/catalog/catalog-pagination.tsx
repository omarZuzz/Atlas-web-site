import Link from 'next/link';
import type { PaginationMeta } from '@atlas/shared';
import { catalogCopy } from '@/data/catalog-copy';
import { catalogHref, type CatalogQuery } from '@/lib/catalog-query';

const copy = catalogCopy.pagination;
const linkClass = 'rounded-[var(--radius-field)] px-3 py-1 text-navy hover:bg-white';

/** Paginación de un listado: conserva búsqueda y filtro. */
export function CatalogPagination({
  basePath,
  query,
  meta,
}: {
  basePath: string;
  query: CatalogQuery;
  meta: PaginationMeta;
}) {
  const href = (page: number) => catalogHref(basePath, { ...query, page });
  return (
    <nav
      aria-label="Paginación"
      className="flex flex-wrap items-center justify-between gap-2 text-sm"
    >
      <p className="text-gray-600">
        {copy.total(meta.totalItems)} · {copy.page(meta.page, meta.totalPages)}
      </p>
      <div className="flex gap-2">
        {meta.page > 1 ? (
          <Link href={href(meta.page - 1)} className={linkClass}>
            ← {copy.previous}
          </Link>
        ) : null}
        {meta.page < meta.totalPages ? (
          <Link href={href(meta.page + 1)} className={linkClass}>
            {copy.next} →
          </Link>
        ) : null}
      </div>
    </nav>
  );
}
