import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { CruiseDetail } from '@/components/public/cruise/cruise-detail';
import { CruiseHero } from '@/components/public/cruise/cruise-hero';
import { getPublicExchangeRate } from '@/lib/exchange-rate';
import { getPublicPackage } from '@/lib/public-packages';

type Props = { params: Promise<{ slug: string }> };

/**
 * Ficha del crucero (frame "Ficha de producto" del Figma, D-82). Sale de `GET /packages/:slug`:
 * solo paquetes que se ven en el sitio (D-77). Un slug antiguo redirige con 301 (HU-CRU-25 · 6).
 * ISR por tag `package:<slug>`; las páginas se generan en la primera visita.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const response = await getPublicPackage((await params).slug);
  if (response?.kind !== 'package') return {};
  const detail = response.package;
  return {
    title: detail.metaTitle ?? detail.title,
    description: detail.metaDescription ?? detail.summary,
  };
}

export default async function CruisePage({ params }: Props) {
  const { slug } = await params;
  const [response, rate] = await Promise.all([getPublicPackage(slug), getPublicExchangeRate()]);
  if (!response) notFound();
  if (response.kind === 'redirect') permanentRedirect(`/cruceros/${response.slug}`);

  return (
    <>
      <CruiseHero detail={response.package} />
      <CruiseDetail detail={response.package} rate={rate} />
    </>
  );
}
