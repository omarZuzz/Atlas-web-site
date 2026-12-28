import { USD_AMOUNT_PATTERN } from '@atlas/shared';

/**
 * Texto de un monto escrito en el formulario → texto decimal para la API.
 * Con coma decimal (es-CL) los puntos son miles: `'1.048,50'` → `'1048.50'`; sin coma, se deja.
 */
export const normalizeAmount = (value: string): string => {
  const text = value.trim();
  return text.includes(',') ? text.replace(/\./g, '').replace(',', '.') : text;
};

/** `true` si el texto es un monto USD válido (≥ 0, hasta 2 decimales). */
export const isUsdAmount = (value: string): boolean =>
  USD_AMOUNT_PATTERN.test(normalizeAmount(value));

/** Monto de la API (`'20.00'`) para mostrar en un campo (`'20'`, `'22,5'`). */
export const amountToInput = (value: string | null): string => {
  if (value === null) return '';
  if (!value.includes('.')) return value;
  return value.replace(/0+$/, '').replace(/\.$/, '').replace('.', ',');
};
