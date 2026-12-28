import type { PublicPackageSort } from '@atlas/shared';

/**
 * Sitio público (D-77). Un paquete se ve si está Publicado, su fecha límite no llegó y tiene al
 * menos una salida a la venta: la misma regla que `isPubliclyVisible` y la tarea `expire-packages`,
 * para no mostrar un vencido entre dos ejecuciones (HU-CRU-31 · criterio 6).
 */

/** Lo que la tarjeta pública necesita del paquete. Montos USD como texto decimal. */
export interface PublicPackageSummary {
  id: string;
  slug: string;
  title: string;
  summary: string;
  durationDays: number;
  durationNights: number;
  shipId: string;
  regionId: string;
  departurePortId: string;
  coverMediaId: string | null;
  /** En su orden. */
  badges: string[];
  minPriceUsd: string | null;
  /** `AAAA-MM-DD`. */
  nextDepartureDate: string | null;
  /** Salidas a la venta (`AAAA-MM-DD`), por fecha. */
  departureDates: string[];
  /** Puertos del itinerario en el orden de los días (con repetidos). */
  itineraryPortIds: string[];
}

export interface PublicPackageFilter {
  now: Date;
  /** Día de negocio (Santiago), `AAAA-MM-DD`. */
  today: string;
  regionId?: string;
  /** `[]` = ningún barco coincide (lista vacía). */
  shipIds?: string[];
  /** Con alguna salida a la venta en `[from, to)`, `AAAA-MM-DD`. */
  departureRange?: { from: string; to: string };
  sort: PublicPackageSort;
  page: number;
  pageSize: number;
}

export interface PublicPackageRepository {
  /** Paquetes visibles con los filtros, paginados. */
  listVisible(filter: PublicPackageFilter): Promise<{
    items: PublicPackageSummary[];
    totalItems: number;
  }>;
  /** Todos los visibles, por la salida más próxima: para los contadores de los filtros. */
  findAllVisible(now: Date, today: string): Promise<PublicPackageSummary[]>;
  /** Id del paquete con ese slug, en cualquier estado. */
  findIdBySlug(slug: string): Promise<string | null>;
  /** HU-CRU-25 · criterio 6: slug actual del paquete que antes usaba `oldSlug`. */
  findCurrentSlug(oldSlug: string): Promise<string | null>;
}

export const PUBLIC_PACKAGE_REPOSITORY = Symbol('PUBLIC_PACKAGE_REPOSITORY');

/** `AAAA-MM` del mes siguiente. */
const nextMonth = (month: string): string => {
  const [year, monthNumber] = month.split('-').map(Number) as [number, number];
  return monthNumber === 12
    ? `${year + 1}-01`
    : `${year}-${String(monthNumber + 1).padStart(2, '0')}`;
};

/** `AAAA-MM` → rango `[from, to)` del mes; si es el mes en curso, desde hoy. */
export const monthRange = (month: string, today: string): { from: string; to: string } => {
  const first = `${month}-01`;
  return { from: first > today ? first : today, to: `${nextMonth(month)}-01` };
};

/** Los `count` meses (`AAAA-MM`) desde el de `today`. */
export const upcomingMonths = (today: string, count: number): string[] => {
  const months = [today.slice(0, 7)];
  while (months.length < count) months.push(nextMonth(months[months.length - 1]!));
  return months;
};

/** Ruta del paquete: puerto de salida y luego los del itinerario, sin repetir. */
export const routePortIds = (summary: PublicPackageSummary): string[] => [
  ...new Set([summary.departurePortId, ...summary.itineraryPortIds]),
];

/** Si alguna de las fechas cae en el rango `[from, to)`. */
export const hasDateIn = (dates: readonly string[], range: { from: string; to: string }): boolean =>
  dates.some((date) => date >= range.from && date < range.to);
