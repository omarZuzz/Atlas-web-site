import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/public/site-footer';
import { SiteHeader } from '@/components/public/site-header';
import { WhatsAppBubble } from '@/components/public/whatsapp-bubble';
import { getPublicPackageFilters } from '@/lib/public-packages';

/**
 * El header va sobre la foto de cabecera de cada página (Figma); las páginas sin foto usan
 * `PageTop` para dejarle un fondo navy.
 */
export default async function PublicLayout({ children }: { children: ReactNode }) {
  const filters = await getPublicPackageFilters();
  return (
    <>
      <SiteHeader filters={filters} />
      <main>{children}</main>
      <SiteFooter />
      <WhatsAppBubble />
    </>
  );
}
