import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageTop } from '@/components/public/page-top';
import { ProductDetail } from '@/components/public/product-detail';
import { findSample, samplePackages } from '@/data/sample-packages';
import { getPublicExchangeRate } from '@/lib/exchange-rate';

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return samplePackages.filter((item) => item.kind === 'cruise').map(({ slug }) => ({ slug }));
}

// TODO(api): reemplazar por apiClient.get(`/cruises/${slug}`, ...) cuando exista el endpoint.
const getCruise = async (slug: string) => findSample('cruise', slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await getCruise((await params).slug);
  return item ? { title: item.title, description: item.summary } : {};
}

export default async function CruisePage({ params }: Props) {
  const item = await getCruise((await params).slug);
  if (!item) notFound();
  return (
    <>
      <PageTop />
      <div className="site-container py-10">
        <ProductDetail item={item} rate={await getPublicExchangeRate()} />
      </div>
    </>
  );
}
