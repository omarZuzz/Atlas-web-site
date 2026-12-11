import {
  endOfBusinessDay,
  toBusinessDate,
  validateCancellationTiers,
  type PackagePublishIssueCode,
} from '@atlas/shared';
import type { PackageRecord } from './package.js';

/** Salidas que se pueden vender: activas, con zarpe desde hoy (Santiago) y con precio. */
export const sellableDepartures = (pkg: PackageRecord, now: Date) => {
  const today = toBusinessDate(now);
  return pkg.departures.filter(
    (departure) =>
      departure.status === 'ACTIVE' &&
      departure.departureDate >= today &&
      departure.priceFromUsd !== null,
  );
};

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

  if (pkg.cancellationTiers.length === 0) issues.push('CANCELLATION_MISSING');
  else if (validateCancellationTiers(pkg.cancellationTiers).length > 0) {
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
