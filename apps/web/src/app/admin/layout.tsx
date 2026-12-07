import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { layoutCopy } from '@/data/navigation';

/** Todo /admin queda fuera de buscadores. */
export const metadata: Metadata = {
  title: { default: layoutCopy.adminTitle, template: `%s · ${layoutCopy.adminTitle}` },
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-dvh bg-bg-soft">{children}</div>;
}
