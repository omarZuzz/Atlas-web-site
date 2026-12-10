'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { CurrentExchangeRate } from '@atlas/shared';
import type { Currency } from '@/lib/money';

interface CurrencyContextValue {
  /** Moneda elegida; CLP solo si hay tipo de cambio válido. */
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  rate: CurrentExchangeRate | null;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

/**
 * HU-CRU-14 · criterio 2: moneda de la ficha pública. Todos los `PublicPrice` dentro cambian a la
 * vez y sin recargar. El tipo de cambio llega del servidor (`getPublicExchangeRate`).
 */
export function CurrencyProvider({
  rate,
  children,
}: {
  rate: CurrentExchangeRate | null;
  children: ReactNode;
}) {
  const [selected, setCurrency] = useState<Currency>('USD');
  const currency: Currency = rate ? selected : 'USD';
  const value = useMemo(() => ({ currency, setCurrency, rate }), [currency, rate]);
  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export const useCurrency = (): CurrencyContextValue => {
  const value = useContext(CurrencyContext);
  if (!value) throw new Error('useCurrency debe usarse dentro de <CurrencyProvider>');
  return value;
};
