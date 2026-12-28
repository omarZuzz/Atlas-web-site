import type { Prisma } from '../../../generated/prisma/client.js';

/** `Decimal` de Prisma → texto con 2 decimales (`'20.00'`); nunca `number` para dinero. */
export const decimalToString = (value: Prisma.Decimal | null): string | null =>
  value === null ? null : value.toFixed(2);
