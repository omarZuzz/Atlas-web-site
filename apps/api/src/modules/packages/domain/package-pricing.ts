import type { DepartureStatus } from '@atlas/shared';

/**
 * HU-CRU-12 · criterio 4 y HU-CRU-13 · criterio 2: precio "desde" de cada salida y del paquete.
 * Se calcula en centavos con `bigint` (exacto, sin `number` para dinero).
 */
export interface PricingDeparture {
  id: string;
  departureDate: string;
  status: DepartureStatus;
  priceFromUsd: string | null;
}

export interface PricingFare {
  departureId: string | null;
  programPriceUsd: string;
  taxesUsd: string;
}

export interface PackagePricing {
  /** Solo las salidas con tarifas: su precio pasa a ser la tarifa por pasajero más baja. */
  departurePrices: Map<string, string>;
  minPriceUsd: string | null;
  nextDepartureDate: string | null;
}

const toCents = (value: string): bigint => {
  const [units = '0', decimals = ''] = value.split('.');
  return BigInt(units) * 100n + BigInt(decimals.padEnd(2, '0').slice(0, 2));
};

const fromCents = (cents: bigint): string =>
  `${cents / 100n}.${(cents % 100n).toString().padStart(2, '0')}`;

const min = (values: bigint[]): bigint | null =>
  values.length === 0 ? null : values.reduce((a, b) => (b < a ? b : a));

/**
 * - Con tarifas, el precio de la salida es el menor total por pasajero (programa + impuestos) entre
 *   las tarifas de esa salida y las que sirven para todas.
 * - El precio del paquete es el menor entre las salidas activas que no han zarpado; las agotadas no
 *   cuentan (HU-CRU-12 · criterio 5). La próxima salida, la más cercana de esas.
 */
export const computePricing = (
  departures: readonly PricingDeparture[],
  fares: readonly PricingFare[],
  today: string,
): PackagePricing => {
  const departurePrices = new Map<string, string>();
  const prices: bigint[] = [];
  let nextDepartureDate: string | null = null;
  for (const departure of departures) {
    const fromFares = min(
      fares
        .filter((fare) => fare.departureId === null || fare.departureId === departure.id)
        .map((fare) => toCents(fare.programPriceUsd) + toCents(fare.taxesUsd)),
    );
    if (fromFares !== null) departurePrices.set(departure.id, fromCents(fromFares));
    const price =
      fromFares ?? (departure.priceFromUsd !== null ? toCents(departure.priceFromUsd) : null);
    if (departure.status !== 'ACTIVE' || departure.departureDate < today) continue;
    if (price !== null) prices.push(price);
    if (nextDepartureDate === null || departure.departureDate < nextDepartureDate) {
      nextDepartureDate = departure.departureDate;
    }
  }
  const lowest = min(prices);
  return {
    departurePrices,
    minPriceUsd: lowest === null ? null : fromCents(lowest),
    nextDepartureDate,
  };
};

/** Suma exacta de dos montos USD (`'457' + '342'` → `'799.00'`). */
export const addUsd = (a: string, b: string): string => fromCents(toCents(a) + toCents(b));

/** Monto USD por un entero (total cabina = total por pasajero × personas). */
export const timesUsd = (amount: string, times: number): string =>
  fromCents(toCents(amount) * BigInt(times));

/** El menor de dos montos USD; `null` cuenta como "sin precio" (sitio público, D-77). */
export const minUsd = (a: string | null, b: string | null): string | null => {
  if (a === null) return b;
  if (b === null) return a;
  return toCents(b) < toCents(a) ? b : a;
};
