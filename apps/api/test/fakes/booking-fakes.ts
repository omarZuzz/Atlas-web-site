import type { BookingRequestStatus } from '@atlas/shared';
import type {
  BookableDeparture,
  PackageBookingLookupService,
} from '../../src/modules/packages/application/package-booking-lookup.service.js';
import type {
  BookingRequestListQuery,
  BookingRequestRecord,
  BookingRequestRepository,
  NewBookingRequest,
} from '../../src/modules/bookings/domain/booking-request.js';

/** Salida de ejemplo (ficha del cliente): MSC Meraviglia – Caribe y Bahamas, zarpe 2027-01-10. */
export const MERAVIGLIA: BookableDeparture = {
  packageId: 'pkg-meraviglia',
  packageSlug: 'msc-meraviglia-caribe-y-bahamas',
  packageTitle: 'MSC Meraviglia – Caribe y Bahamas',
  departureId: 'dep-1',
  departureDate: '2027-01-10',
  returnDate: '2027-01-17',
  departurePort: 'Miami, Estados Unidos',
  nights: 7,
  cabins: [
    { id: 'cab-interior', name: 'Interior' },
    { id: 'cab-balcon', name: 'Balcón' },
  ],
};

/** Solo conoce las salidas que se le pasan (las demás no están a la venta). */
export class FakeBookingLookup implements Pick<PackageBookingLookupService, 'findBookable'> {
  constructor(readonly departures: BookableDeparture[] = [MERAVIGLIA]) {}

  findBookable(slug: string, departureId: string): Promise<BookableDeparture | null> {
    return Promise.resolve(
      this.departures.find(
        (item) => item.packageSlug === slug && item.departureId === departureId,
      ) ?? null,
    );
  }
}

/** Solicitudes en memoria con el mismo orden y conteo que Prisma. */
export class InMemoryBookingRequests implements BookingRequestRepository {
  readonly rows: (BookingRequestRecord & { ip: string | null; userAgent: string | null })[] = [];
  private seq = 0;

  create(request: NewBookingRequest): Promise<BookingRequestRecord> {
    this.seq += 1;
    const at = new Date(Date.UTC(2026, 11, 17, 12, 0, this.seq));
    const row = {
      ...request,
      id: `br-${this.seq}`,
      status: 'NEW' as const,
      createdAt: at,
      updatedAt: at,
    };
    this.rows.push(row);
    return Promise.resolve(row);
  }

  findById(id: string): Promise<BookingRequestRecord | null> {
    return Promise.resolve(this.rows.find((row) => row.id === id) ?? null);
  }

  list(query: BookingRequestListQuery) {
    const needle = query.search?.toLowerCase() ?? null;
    const matching = this.rows.filter(
      (row) =>
        !needle ||
        row.fullName.toLowerCase().includes(needle) ||
        row.email.toLowerCase().includes(needle),
    );
    const counts = { ALL: matching.length, NEW: 0, CONTACTED: 0, CLOSED: 0, DISCARDED: 0 };
    for (const row of matching) counts[row.status] += 1;
    const filtered = matching
      .filter((row) => !query.status || row.status === query.status)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return Promise.resolve({
      items: filtered.slice(query.skip, query.skip + query.take),
      totalItems: filtered.length,
      counts,
    });
  }

  updateStatus(id: string, status: BookingRequestStatus): Promise<BookingRequestRecord> {
    const row = this.rows.find((item) => item.id === id)!;
    row.status = status;
    return Promise.resolve(row);
  }
}
