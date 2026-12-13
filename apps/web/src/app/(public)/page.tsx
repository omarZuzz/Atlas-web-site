import Link from 'next/link';
import { PageTop } from '@/components/public/page-top';
import { PlaceholderNotice } from '@/components/public/placeholder-notice';
import { homeCopy } from '@/data/pages-copy';

export default function HomePage() {
  return (
    <>
      <PageTop />
      <section className="site-container flex flex-col gap-6 py-10">
        <PlaceholderNotice />
        <p className="text-sm font-bold uppercase tracking-widest text-gold">{homeCopy.eyebrow}</p>
        <h1 className="font-serif text-6xl leading-none text-navy md:text-8xl">{homeCopy.title}</h1>
        <p className="max-w-2xl text-lg">{homeCopy.intro}</p>
        <div className="flex flex-wrap gap-4">
          <Link
            href="/buscar"
            className="optical-center rounded-pill bg-navy px-6 py-3 font-bold text-white"
          >
            {homeCopy.ctaSearch}
          </Link>
          <Link
            href="/admin"
            className="optical-center rounded-pill border border-gold px-6 py-3 font-bold text-navy"
          >
            {homeCopy.ctaAdmin}
          </Link>
        </div>
      </section>
    </>
  );
}
