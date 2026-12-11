import type { CurrentExchangeRate } from '@atlas/shared';
import { moneyCopy } from '@/data/exchange-rate-copy';
import { formatClp, formatShortDateTime, formatUsd } from '@/lib/format';
import { clpFor, type UsdAmount } from '@/lib/money';

/**
 * HU-CRU-14 · criterios 1 y 3: monto del panel en USD (moneda base fija) con su equivalente en CLP
 * en gris. Sin tipo de cambio válido muestra solo USD.
 */
export function Money({
  usd,
  rate,
  showNote = true,
}: {
  usd: UsdAmount;
  rate: CurrentExchangeRate | null;
  /** En tablas la nota de referencia va una sola vez, fuera de las celdas. */
  showNote?: boolean;
}) {
  const clp = clpFor(usd, rate);
  return (
    <span className="inline-flex flex-col">
      <span className="font-bold text-navy">{formatUsd(Number(usd))}</span>
      {clp !== null && rate ? (
        <span className="text-xs text-gray-600">
          {formatClp(clp)}
          {showNote ? (
            <span className="block">
              {moneyCopy.adminNote(formatShortDateTime(rate.referenceAt))}
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
