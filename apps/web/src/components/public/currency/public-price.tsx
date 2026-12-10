'use client';

import { moneyCopy } from '@/data/exchange-rate-copy';
import { formatClp, formatDate, formatUsd } from '@/lib/format';
import { clpFor, type UsdAmount } from '@/lib/money';
import { useCurrency } from './currency-provider';

/** Monto público en la moneda elegida (HU-CRU-14 · criterio 2). */
export function PublicPrice({ usd, className }: { usd: UsdAmount; className?: string }) {
  const { currency, rate } = useCurrency();
  const clp = currency === 'CLP' ? clpFor(usd, rate) : null;
  return (
    <span className={className}>{clp !== null ? formatClp(clp) : formatUsd(Number(usd))}</span>
  );
}

/** Nota obligatoria cuando se muestran pesos: el CLP es referencial. */
export function CurrencyNote({ className }: { className?: string }) {
  const { currency, rate } = useCurrency();
  if (currency !== 'CLP' || !rate) return null;
  return <p className={className}>{moneyCopy.publicNote(formatDate(rate.referenceAt))}</p>;
}
