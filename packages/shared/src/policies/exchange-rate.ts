/**
 * Tipo de cambio USD → CLP (HU-CRU-40, HU-CRU-41). Lo usan la API y la web para calcular igual.
 * Los montos viajan como texto decimal (`'799.00'`, `'950.1234'`) para no perder precisión:
 * el cálculo se hace con enteros exactos (BigInt), nunca con `number`.
 */

/** HU-CRU-40 · criterio 3: un dólar fuera de este rango se guarda como inválido. */
export const EXCHANGE_RATE_RANGE = { min: 500, max: 2000 } as const;

/** HU-CRU-41: margen (spread) permitido, en porcentaje. */
export const SPREAD_PCT_RANGE = { min: 0, max: 10 } as const;

export const CLP_ROUNDINGS = ['NONE', 'THOUSAND', 'TEN_THOUSAND'] as const;
export type ClpRounding = (typeof CLP_ROUNDINGS)[number];

/**
 * Sentido del redondeo del CLP. Confirmado por el cliente: hacia arriba (D-26).
 * "Sin redondeo" también sube al peso entero, porque el CLP no tiene decimales.
 */
export const CLP_ROUNDING_DIRECTION: 'up' | 'nearest' = 'up';

const ROUNDING_STEP: Record<ClpRounding, bigint> = {
  NONE: 1n,
  THOUSAND: 1000n,
  TEN_THOUSAND: 10000n,
};

export interface ClpConversion {
  /** Pesos por dólar, p. ej. `'950.1234'`. */
  rate: string;
  /** Margen en porcentaje, p. ej. `2` o `'2.5'`. */
  spreadPct: string | number;
  rounding: ClpRounding;
}

const DECIMAL = /^(\d+)(?:\.(\d+))?$/;

/** Texto decimal no negativo → entero escalado (`'2.5'` → 25n con escala 1). */
const parseDecimal = (value: string | number, field: string): { units: bigint; scale: number } => {
  const text = typeof value === 'number' ? String(value) : value.trim();
  const match = DECIMAL.exec(text);
  if (!match?.[1]) throw new RangeError(`${field} no es un número decimal válido: ${text}`);
  const fraction = match[2] ?? '';
  return { units: BigInt(`${match[1]}${fraction}`), scale: fraction.length };
};

const pow10 = (exponent: number): bigint => 10n ** BigInt(exponent);

/** División entera de positivos con el sentido de redondeo configurado. */
const divide = (numerator: bigint, denominator: bigint): bigint => {
  const quotient = numerator / denominator;
  const remainder = numerator % denominator;
  if (remainder === 0n) return quotient;
  if (CLP_ROUNDING_DIRECTION === 'up') return quotient + 1n;
  return remainder * 2n >= denominator ? quotient + 1n : quotient;
};

/**
 * HU-CRU-41: CLP = redondeo(USD × dólar × (1 + margen / 100)).
 * Ej.: USD 799, dólar 950, margen 2 %, a mil → 775.000 (774.231 redondeado hacia arriba).
 */
export const toClp = (
  usd: string | number,
  { rate, spreadPct, rounding }: ClpConversion,
): number => {
  const amount = parseDecimal(usd, 'El monto en USD');
  const dollar = parseDecimal(rate, 'El tipo de cambio');
  const spread = parseDecimal(spreadPct, 'El margen');

  // (100 + margen) / 100, con el margen escalado.
  const spreadFactor = 100n * pow10(spread.scale) + spread.units;
  const numerator = amount.units * dollar.units * spreadFactor;
  const denominator = pow10(amount.scale + dollar.scale + spread.scale) * 100n;

  const step = ROUNDING_STEP[rounding];
  return Number(divide(numerator, denominator * step) * step);
};
