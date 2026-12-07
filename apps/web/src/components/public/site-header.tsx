import Link from 'next/link';
import { layoutCopy, publicNav } from '@/data/navigation';
import { siteConfig } from '@/lib/site-config';

export function SiteHeader() {
  return (
    <header className="bg-navy text-white">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-6 px-4 py-4 md:px-8">
        <Link href="/" className="font-serif text-2xl text-gold-bright">
          {siteConfig.name}
        </Link>
        <nav aria-label="Principal" className="hidden gap-6 text-sm md:flex">
          {publicNav.map((item) => (
            <Link key={item.href} href={item.href} className="hover:text-gold-bright">
              {item.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/buscar"
          className="optical-center rounded-pill bg-gold px-5 py-2 text-sm font-bold uppercase text-white hover:bg-gold-bright hover:text-navy"
        >
          {layoutCopy.headerCta}
        </Link>
      </div>
    </header>
  );
}
