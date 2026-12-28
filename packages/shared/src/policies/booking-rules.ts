import { BOOKING_PASSENGERS } from '../schemas/booking-request.schema.js';

/**
 * D-93 · Cabinas que se pueden pedir en una salida: las que tienen tarifa en ella (o tarifas
 * comunes a todas las salidas), en el orden de las categorías. La usan la ficha y la API.
 */
export const bookableCabins = <T extends { id: string }>(
  cabins: readonly T[],
  fares: readonly { departureId: string | null; cabinCategoryId: string }[],
  departureId: string,
): T[] => {
  const ids = new Set(
    fares
      .filter((fare) => fare.departureId === null || fare.departureId === departureId)
      .map((fare) => fare.cabinCategoryId),
  );
  return cabins.filter((cabin) => ids.has(cabin.id));
};

/** Máximo de menores según los adultos elegidos: no más de 4 pasajeros por cabina. */
export const maxMinors = (adults: number): number =>
  Math.max(0, Math.min(BOOKING_PASSENGERS.minorsMax, BOOKING_PASSENGERS.totalMax - adults));
