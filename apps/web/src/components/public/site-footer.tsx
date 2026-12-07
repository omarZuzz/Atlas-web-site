import { layoutCopy } from '@/data/navigation';

export function SiteFooter() {
  return (
    <footer className="mt-16 bg-navy text-sm text-white/80">
      <div className="mx-auto max-w-[1440px] px-4 py-8 md:px-8">{layoutCopy.footerLegal}</div>
    </footer>
  );
}
