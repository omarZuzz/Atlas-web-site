import '@fontsource/biryani/200.css';
import '@fontsource/biryani/300.css';
import '@fontsource/biryani/400.css';
import '@fontsource/biryani/700.css';
import '@fontsource/biryani/800.css';
import '@fontsource/biryani/900.css';
import '@fontsource/bona-nova/700.css';
import '@fontsource/big-shoulders-display/700';
import '@fontsource/bonheur-royale/400';
import '@fontsource/brawler/700';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { siteConfig } from '@/lib/site-config';

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: siteConfig.name, template: `%s · ${siteConfig.name}` },
  description: siteConfig.description,
};

export const viewport: Viewport = {
  themeColor: '#142654',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-CL">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
