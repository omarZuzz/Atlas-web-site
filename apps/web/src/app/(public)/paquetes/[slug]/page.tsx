import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageTop } from '@/components/public/page-top';
import { ProductDetail } from '@/components/public/product-detail';
import { findSample, samplePackages } from '@/data/sample-packages';
import { getPublicExchangeRate } from '@/lib/exchange-rate';

/**
 * Ficha de paquete con ISR: se genera estática y se regenera cada hora, o al instante
 * cuando la API llama a POST /_internal/revalidate al publicar/editar el paquete.
 */
export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return samplePackages.filter((item) => item.kind === 'package').map(({ slug }) => ({ slug }));
}

// TODO(api): reemplazar por apiClient.get(`/packages/${slug}`, { schema, next: { tags: [`package:${slug}`] } }).
const getPackage = async (slug: string) => findSample('package', slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await getPackage((await params).slug);
  return item ? { title: item.title, description: item.summary } : {};
}

export default async function PackagePage({ params }: Props) {
  const item = await getPackage((await params).slug);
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
