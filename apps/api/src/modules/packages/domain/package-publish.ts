import {
  endOfBusinessDay,
  isDepartureOnSale,
  validateCancellationTiers,
  type PackagePublishIssueCode,
} from '@atlas/shared';
import type { PackageRecord } from './package.js';

/** Salidas que se pueden vender: activas, sin zarpar ni cerrar su venta (Santiago) y con precio. */
export const sellableDepartures = (pkg: PackageRecord, now: Date) =>
  pkg.departures.filter(
    (departure) => isDepartureOnSale(departure, now) && departure.priceFromUsd !== null,
  );

/**
 * D-63 · Qué le falta a un paquete para publicarse (la lista completa, en el orden de los pasos).
 * No se exigen ítems en "Incluye" (D-60), vuelos (D-56) ni tarjetas "Lo mejor del viaje".
 */
export const packagePublishIssues = (pkg: PackageRecord, now: Date): PackagePublishIssueCode[] => {
  const issues: PackagePublishIssueCode[] = [];
  if (!pkg.summary.trim()) issues.push('SUMMARY_MISSING');
  if (!pkg.description.trim()) issues.push('DESCRIPTION_MISSING');

  const sellable = sellableDepartures(pkg, now);
  if (sellable.length === 0) issues.push('NO_SELLABLE_DEPARTURE');

  const days = pkg.itineraryDays;
  if (days.length === 0) issues.push('ITINERARY_MISSING');
  else if (days[0]?.dayType !== 'PORT' || days.at(-1)?.dayType !== 'PORT') {
    issues.push('ITINERARY_NOT_PORT_TO_PORT');
  }

  // D-89: la política de cancelación es opcional; si se cargó, debe cumplir las reglas de D-34.
  if (
    pkg.cancellationTiers.length > 0 &&
    validateCancellationTiers(pkg.cancellationTiers).length > 0
  ) {
    issues.push('CANCELLATION_INVALID');
  }

  if (!pkg.saleDeadlineAt) issues.push('DEADLINE_MISSING');
  else if (pkg.saleDeadlineAt <= now) issues.push('DEADLINE_PAST');
  else {
    const last = sellable
      .map((departure) => departure.departureDate)
      .sort()
      .at(-1);
    if (last && pkg.saleDeadlineAt > endOfBusinessDay(last)) {
      issues.push('DEADLINE_AFTER_LAST_DEPARTURE');
    }
  }
  return issues;
};
