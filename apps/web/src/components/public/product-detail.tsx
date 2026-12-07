import { PlaceholderNotice } from '@/components/public/placeholder-notice';
import { productCopy } from '@/data/pages-copy';
import type { SamplePackage } from '@/data/sample-packages';
import { formatUsd } from '@/lib/format';

/** Ficha reutilizada por paquetes y cruceros (placeholder sin lógica de negocio). */
export function ProductDetail({ item }: { item: SamplePackage }) {
  return (
    <article className="flex flex-col gap-8">
      <PlaceholderNotice />
      <header className="flex flex-col gap-2">
        <p className="text-sm font-bold uppercase tracking-widest text-gold">{item.destination}</p>
        <h1 className="font-serif text-5xl text-navy">{item.title}</h1>
        <p className="max-w-2xl">{item.summary}</p>
      </header>

      <div className="grid gap-8 md:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-8">
          <section>
            <h2 className="mb-3 font-serif text-2xl text-navy">{productCopy.itinerary}</h2>
            <ol className="flex flex-col gap-2">
              {item.itinerary.map((stop) => (
                <li key={stop.day} className="rounded-card bg-bg-soft px-4 py-3">
                  <span className="font-bold text-navy">{productCopy.day(stop.day)}:</span>{' '}
                  {stop.title}
                </li>
              ))}
            </ol>
          </section>
          <section>
            <h2 className="mb-3 font-serif text-2xl text-navy">{productCopy.includes}</h2>
            <ul className="list-inside list-disc">
              {item.includes.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="h-fit rounded-card p-6 shadow-soft">
          <p className="text-sm">{productCopy.from}</p>
          <p className="font-serif text-4xl text-navy">{formatUsd(item.priceFromUsd)}</p>
          <p className="text-sm">
            {productCopy.perPerson} · {productCopy.nights(item.nights)}
          </p>
          {/* TODO(integraciones): enlazar al motor de reservas por producto. */}
          <button
            type="button"
            disabled
            className="optical-center mt-4 w-full rounded-pill bg-navy py-3 font-bold text-white disabled:opacity-60"
          >
            {productCopy.book}
          </button>
        </aside>
      </div>
    </article>
  );
}
