import Link from 'next/link';
import { adminNav, layoutCopy } from '@/data/navigation';

export function AdminSidebar() {
  return (
    <aside className="w-full shrink-0 bg-navy text-white md:min-h-dvh md:w-64">
      <div className="px-6 py-5 font-serif text-xl text-gold-bright">{layoutCopy.adminTitle}</div>
      <nav aria-label="Panel" className="flex flex-col pb-6 text-sm">
        {adminNav.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="flex items-center justify-between px-6 py-2 hover:bg-white/10"
          >
            {item.label}
            {'soon' in item && item.soon ? (
              <span className="rounded-pill bg-white/10 px-2 text-[10px] uppercase">
                {layoutCopy.soonBadge}
              </span>
            ) : null}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
