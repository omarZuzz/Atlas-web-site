'use client';

import type { PublicPackageDetail } from '@atlas/shared';
import Image from 'next/image';
import { cruiseCopy } from '@/data/cruise-copy';
import { discountPercent } from '@/lib/cruise-detail';
import { mediaUrl } from '@/lib/media-url';
import { PublicPrice } from '../currency/public-price';

type Fare = PublicPackageDetail['fares'][number];

/** Tabla de tarifas por cabina de la salida elegida (HU-CRU-13), en la moneda elegida. */
export function FaresTable({
  fares,
  detail,
  caption,
}: {
  fares: Fare[];
  detail: Pick<PublicPackageDetail, 'cabinCategories' | 'fareVariants' | 'extras'>;
  caption: string;
}) {
  const copy = cruiseCopy.fares;
  const cabins = new Map(detail.cabinCategories.map((cabin) => [cabin.id, cabin]));
  const variants = new Map(detail.fareVariants.map((variant) => [variant.id, variant.name]));
  const linkedVariants = new Set(detail.extras.map((extra) => extra.variantId).filter(Boolean));
  const head = 'px-3 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-600';

  return (
    <section aria-labelledby="tarifas-title" className="mt-10">
      <h3 id="tarifas-title" className="font-slab text-2xl font-bold text-navy">
        {copy.title}
      </h3>
      {fares.length === 0 ? (
        <p className="mt-4 rounded-[18px] bg-white p-5 text-navy">{copy.none}</p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-[18px] bg-white shadow-card">
          <table className="w-full min-w-[860px] border-collapse text-sm">
            <caption className="sr-only">{caption}</caption>
            <thead className="border-b border-gray-200">
              <tr>
                <th scope="col" className={head}>
                  {copy.cabin}
                </th>
                <th scope="col" className={head}>
                  {copy.variant}
                </th>
                <th scope="col" className={head}>
                  {copy.occupancy}
                </th>
                <th scope="col" className={`${head} text-right`}>
                  {copy.program}
                </th>
                <th scope="col" className={`${head} text-right`}>
                  {copy.taxes}
                </th>
                <th scope="col" className={`${head} text-right`}>
                  {copy.total}
                </th>
                <th scope="col" className={`${head} text-right`}>
                  {copy.totalCabin}
                </th>
              </tr>
            </thead>
            <tbody>
              {fares.map((fare, i) => {
                const cabin = cabins.get(fare.cabinCategoryId);
                const variant = fare.variantId ? variants.get(fare.variantId) : null;
                const size = cabin ? copy.size(cabin.sizeMinM2, cabin.sizeMaxM2) : null;
                const discount = discountPercent(fare.previousPriceUsd, fare.programPriceUsd);
                return (
                  <tr
                    key={`${fare.cabinCategoryId}-${fare.variantId}-${fare.occupancy}-${i}`}
                    className="border-b border-gray-200 last:border-0"
                  >
                    <th scope="row" className="px-3 py-3 text-left font-normal">
                      <span className="flex items-center gap-3">
                        {cabin?.photo && (
                          <span className="relative size-12 shrink-0 overflow-hidden rounded-[10px]">
                            <Image
                              src={mediaUrl(cabin.photo.url)}
                              alt=""
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          </span>
                        )}
                        <span>
                          <span className="block font-bold text-navy">{cabin?.name}</span>
                          {size && <span className="block text-xs text-gray-600">{size}</span>}
                          {fare.isGuaranteed && (
                            <span className="block text-xs font-bold text-gold-deep">
                              {copy.guaranteed}
                            </span>
                          )}
                        </span>
                      </span>
                    </th>
                    <td className="px-3 py-3">
                      {variant && fare.variantId && linkedVariants.has(fare.variantId) ? (
                        <a
                          href={`#adicional-${fare.variantId}`}
                          className="text-navy underline decoration-gold-bright underline-offset-2"
                        >
                          {variant}
                        </a>
                      ) : (
                        (variant ?? copy.noVariant)
                      )}
                    </td>
                    <td className="px-3 py-3">{copy.persons(fare.occupancy)}</td>
                    <td className="px-3 py-3 text-right">
                      {fare.previousPriceUsd && discount !== null && (
                        <span className="block text-xs text-gray-400">
                          <span className="sr-only">{copy.before} </span>
                          <s>
                            <PublicPrice usd={fare.previousPriceUsd} />
                          </s>{' '}
                          <span className="font-bold text-gold-deep">
                            {copy.discount(discount)}
                          </span>
                        </span>
                      )}
                      <PublicPrice usd={fare.programPriceUsd} />
                    </td>
                    <td className="px-3 py-3 text-right">
                      <PublicPrice usd={fare.taxesUsd} />
                    </td>
                    <td className="px-3 py-3 text-right font-black text-navy">
                      <PublicPrice usd={fare.totalPerPersonUsd} />
                    </td>
                    <td className="px-3 py-3 text-right">
                      <PublicPrice usd={fare.totalCabinUsd} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
