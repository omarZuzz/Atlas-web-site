'use client';

import { moneyCopy } from '@/data/exchange-rate-copy';
import { CURRENCIES } from '@/lib/money';
import { useCurrency } from './currency-provider';

/** Selector USD / CLP. No se muestra si no hay tipo de cambio válido (solo USD). */
export function CurrencyToggle() {
  const { currency, setCurrency, rate } = useCurrency();
  if (!rate) return null;
  return (
    <div
      role="group"
      aria-label={moneyCopy.toggleLabel}
      className="inline-flex rounded-pill bg-bg-soft p-1"
    >
      {CURRENCIES.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={currency === option}
          onClick={() => setCurrency(option)}
          className={[
            'rounded-pill px-4 py-1 text-sm font-bold transition',
            currency === option ? 'bg-navy text-white' : 'text-navy hover:bg-white',
          ].join(' ')}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
