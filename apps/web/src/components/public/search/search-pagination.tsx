import Link from 'next/link';
import { searchCopy } from '@/data/search-copy';
import { pageItems, searchPageHref, type SearchFilters } from '@/lib/search-query';
import { ArrowLeftIcon, ArrowRightIcon } from '../public-icons';

const itemClass =
  'optical-center grid h-[40px] min-w-[40px] place-items-center rounded-pill px-3 text-sm font-bold';

/** Paginación del buscador: enlaces reales, así cada página tiene su URL. */
export function SearchPagination({
  filters,
  totalPages,
}: {
  filters: SearchFilters;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;
  const { page } = filters;
  const copy = searchCopy.pagination;

  return (
    <nav aria-label={copy.label} className="mt-12 flex justify-center">
      <ul className="flex flex-wrap items-center gap-2">
        {page > 1 && (
          <li>
            <Link
              href={searchPageHref(filters, page - 1)}
              className={`${itemClass} gap-2 text-navy hover:bg-gray-200/60`}
            >
              <ArrowLeftIcon className="size-4" />
              {copy.prev}
            </Link>
          </li>
        )}
        {pageItems(page, totalPages).map((item, index) =>
          item === null ? (
            <li key={`gap-${index}`} aria-hidden="true" className="px-1 text-gray-400">
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                href={searchPageHref(filters, item)}
                aria-label={copy.page(item)}
                aria-current={item === page ? 'page' : undefined}
                className={`${itemClass} ${item === page ? 'bg-navy text-white' : 'text-navy hover:bg-gray-200/60'}`}
              >
                {item}
              </Link>
            </li>
          ),
        )}
        {page < totalPages && (
          <li>
            <Link
              href={searchPageHref(filters, page + 1)}
              className={`${itemClass} gap-2 text-navy hover:bg-gray-200/60`}
            >
              {copy.next}
              <ArrowRightIcon className="size-4" />
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}
