const usd = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 });

/** Formato de moneda del sitio: `$1.048 USD`. */
export const formatUsd = (value: number): string => `$${usd.format(value)} USD`;
