import { Injectable } from '@nestjs/common';
import { BOOKING_REQUEST_STATUSES, type BookingRequestStatus } from '@atlas/shared';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type {
  BookingRequestCounts,
  BookingRequestListQuery,
  BookingRequestRecord,
  BookingRequestRepository,
  NewBookingRequest,
} from '../domain/booking-request.js';

type Row = Prisma.BookingRequestGetPayload<{
  omit: { ip: true; userAgent: true };
}>;

const OMIT = { ip: true, userAgent: true } as const;

/** Columnas `DATE`: se guardan a medianoche UTC y se leen como `AAAA-MM-DD`. */
const toDate = (day: string) => new Date(`${day}T00:00:00Z`);
const toDay = (date: Date) => date.toISOString().slice(0, 10);

const toRecord = (row: Row): BookingRequestRecord => ({
  ...row,
  departureDate: toDay(row.departureDate),
  returnDate: toDay(row.returnDate),
});

/** Búsqueda por nombre o correo (la intercalación de MySQL no distingue mayúsculas). */
const searchWhere = (search: string | null): Prisma.BookingRequestWhereInput =>
  search ? { OR: [{ fullName: { contains: search } }, { email: { contains: search } }] } : {};

@Injectable()
export class PrismaBookingRequestRepository implements BookingRequestRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(request: NewBookingRequest): Promise<BookingRequestRecord> {
    const row = await this.prisma.bookingRequest.create({
      data: {
        ...request,
        departureDate: toDate(request.departureDate),
        returnDate: toDate(request.returnDate),
      },
      omit: OMIT,
    });
    return toRecord(row);
  }

  async findById(id: string): Promise<BookingRequestRecord | null> {
    const row = await this.prisma.bookingRequest.findUnique({ where: { id }, omit: OMIT });
    return row ? toRecord(row) : null;
  }

  async list(query: BookingRequestListQuery) {
    const base = searchWhere(query.search);
    const where: Prisma.BookingRequestWhereInput = query.status
      ? { ...base, status: query.status }
      : base;
    const [rows, totalItems, groups] = await Promise.all([
      this.prisma.bookingRequest.findMany({
        where,
        omit: OMIT,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: query.skip,
        take: query.take,
      }),
      this.prisma.bookingRequest.count({ where }),
      this.prisma.bookingRequest.groupBy({ by: ['status'], where: base, _count: { _all: true } }),
    ]);
    const counts = Object.fromEntries([
      ['ALL', 0],
      ...BOOKING_REQUEST_STATUSES.map((status) => [status, 0]),
    ]) as BookingRequestCounts;
    for (const group of groups) {
      counts[group.status as BookingRequestStatus] = group._count._all;
      counts.ALL += group._count._all;
    }
    return { items: rows.map(toRecord), totalItems, counts };
  }

  async updateStatus(id: string, status: BookingRequestStatus): Promise<BookingRequestRecord> {
    const row = await this.prisma.bookingRequest.update({
      where: { id },
      data: { status },
      omit: OMIT,
    });
    return toRecord(row);
  }
}
