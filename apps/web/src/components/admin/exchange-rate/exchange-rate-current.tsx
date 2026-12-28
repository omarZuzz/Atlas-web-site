import type { CurrentExchangeRate } from '@atlas/shared';
import { exchangeRateCopy, sourceLabel } from '@/data/exchange-rate-copy';
import { formatDateTime, formatExchangeRate } from '@/lib/format';

const copy = exchangeRateCopy.current;

/** HU-CRU-41 · criterio 4: valor vigente, con aviso visible si es manual. */
export function ExchangeRateCurrent({ current }: { current: CurrentExchangeRate | null }) {
  return (
    <section
      aria-labelledby="fx-current-title"
      className="flex flex-col gap-2 rounded-card bg-white p-6 shadow-card"
    >
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="fx-current-title" className="text-xl font-bold text-navy">
          {copy.title}
        </h2>
        {current?.isManual ? (
          <span className="rounded-pill bg-gold-bright px-3 py-0.5 text-xs font-bold uppercase text-navy">
            {copy.manualBadge}
          </span>
        ) : null}
      </div>

      {current ? (
        <>
          <p className="text-navy">
            <span className="font-serif text-4xl">{formatExchangeRate(current.rate)}</span>{' '}
            <span className="text-sm text-gray-600">{copy.perDollar}</span>
          </p>
          <p className="text-sm text-gray-600">
            {copy.reference(formatDateTime(current.referenceAt))} ·{' '}
            {copy.source(sourceLabel(current.source))}
          </p>
          {current.isManual ? <p className="text-sm text-gold-deep">{copy.manualHint}</p> : null}
        </>
      ) : (
        <p className="text-gray-600">{copy.none}</p>
      )}
    </section>
  );
}
