import type { Metadata } from 'next';
import Link from 'next/link';
import { PackageCard } from '@/components/public/home/package-card';
import { PageTop } from '@/components/public/page-top';
import { SearchFilters } from '@/components/public/search/search-filters';
import { SearchPagination } from '@/components/public/search/search-pagination';
import { searchCopy } from '@/data/search-copy';
import { getPublicPackageFilters, searchPublicPackages } from '@/lib/public-packages';
import {
  hasFilters,
  parseSearchParams,
  searchPageHref,
  toListQuery,
  type RawSearchParams,
} from '@/lib/search-query';

export const metadata: Metadata = {
  title: searchCopy.metaTitle,
  description: searchCopy.metaDescription,
};

/**
 * Buscador de cruceros (D-83): filtros por destino, mes de zarpe y naviera en la URL, orden y
 * paginación. Las respuestas de la API se guardan con el tag `packages`, que la API revalida al
 * publicar, editar o vencer un paquete.
 */
export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const filters = parseSearchParams(await searchParams);
  const [options, result] = await Promise.all([
    getPublicPackageFilters(),
    searchPublicPackages(toListQuery(filters)),
  ]);

  return (
    <>
      <PageTop />
      <section aria-labelledby="search-title" className="bg-bg-soft py-12 md:py-16">
        <div className="site-container">
          <header className="mb-8">
            <p className="text-lg font-bold uppercase text-gold-deep">{searchCopy.eyebrow}</p>
            <h1
              id="search-title"
              className="mt-1 font-serif text-[clamp(36px,3.6vw,64px)] font-bold leading-[1.06] text-navy"
            >
              {searchCopy.title}
            </h1>
          </header>

          <SearchFilters filters={filters} options={options} />

          {result === null ? (
            <Message title={searchCopy.unavailable.title} body={searchCopy.unavailable.body} />
          ) : result.data.length === 0 ? (
            result.meta.totalItems > 0 ? (
              <Message
                title={searchCopy.outOfRange}
                link={{ href: searchPageHref(filters), label: searchCopy.firstPage }}
              />
            ) : hasFilters(filters) ? (
              <Message
                title={searchCopy.empty.title}
                body={searchCopy.empty.body}
                link={{
                  href: searchPageHref({ ...filters, region: null, month: null, cruiseLine: null }),
                  label: searchCopy.clear,
                }}
              />
            ) : (
              <Message title={searchCopy.none.title} body={searchCopy.none.body} />
            )
          ) : (
            <>
              <p role="status" className="mb-6 mt-10 text-sm font-bold text-gray-600">
                {searchCopy.count(result.meta.totalItems)}
              </p>
              <ul className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                {result.data.map((card) => (
                  <li key={card.slug} className="flex">
                    <PackageCard card={card} layout="grid" />
                  </li>
                ))}
              </ul>
              <SearchPagination filters={filters} totalPages={result.meta.totalPages} />
            </>
          )}
        </div>
      </section>
    </>
  );
}

function Message({
  title,
  body,
  link,
}: {
  title: string;
  body?: string;
  link?: { href: string; label: string };
}) {
  return (
    <div role="status" className="mt-10 rounded-card bg-white p-8 text-navy">
      <p className="font-slab text-2xl font-bold">{title}</p>
      {body && <p className="mt-2 text-gray-600">{body}</p>}
      {link && (
        <Link
          href={link.href}
          className="mt-5 inline-flex h-[40px] items-center rounded-pill bg-navy px-6 text-sm font-black text-white transition hover:brightness-110"
        >
          <span className="optical-center">{link.label}</span>
        </Link>
      )}
    </div>
  );
}
