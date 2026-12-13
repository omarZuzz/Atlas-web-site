import type { Metadata } from 'next';
import Link from 'next/link';
import { PageTop } from '@/components/public/page-top';
import { PlaceholderNotice } from '@/components/public/placeholder-notice';
import { searchCopy } from '@/data/pages-copy';
import { samplePackages } from '@/data/sample-packages';
import { formatUsd } from '@/lib/format';

export const metadata: Metadata = { title: searchCopy.title };

export default function SearchPage() {
  return (
    <>
      <PageTop />
      <section className="site-container flex flex-col gap-6 py-10">
        <PlaceholderNotice />
        <h1 className="font-serif text-5xl text-navy">{searchCopy.title}</h1>
        <p>{searchCopy.intro}</p>
        <h2 className="font-serif text-2xl text-navy">{searchCopy.resultsTitle}</h2>
        <ul className="grid gap-4 md:grid-cols-2">
          {samplePackages.map((item) => (
            <li key={item.slug} className="rounded-card bg-bg-soft p-6 shadow-card">
              <Link href={`/${item.kind === 'cruise' ? 'cruceros' : 'paquetes'}/${item.slug}`}>
                <p className="font-serif text-2xl text-navy">{item.title}</p>
                <p className="text-sm">{item.destination}</p>
                <p className="mt-2 font-bold text-gold">{formatUsd(item.priceFromUsd)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
