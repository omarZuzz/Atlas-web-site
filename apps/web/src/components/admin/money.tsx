import type { CurrentExchangeRate } from '@atlas/shared';
import { moneyCopy } from '@/data/exchange-rate-copy';
import { formatClp, formatShortDateTime, formatUsd } from '@/lib/format';
import { clpFor, type UsdAmount } from '@/lib/money';

/**
 * HU-CRU-14 · criterios 1 y 3: monto del panel en USD (moneda base fija) con su equivalente en CLP
 * en gris. Sin tipo de cambio válido muestra solo USD.
 */
export function Money({ usd, rate }: { usd: UsdAmount; rate: CurrentExchangeRate | null }) {
  const clp = clpFor(usd, rate);
  return (
    <span className="inline-flex flex-col">
      <span className="font-bold text-navy">{formatUsd(Number(usd))}</span>
      {clp !== null && rate ? (
        <span className="text-xs text-gray-600">
          {formatClp(clp)}{' '}
          <span className="block">
            {moneyCopy.adminNote(formatShortDateTime(rate.referenceAt))}
          </span>
        </span>
      ) : null}
    </span>
  );
}
