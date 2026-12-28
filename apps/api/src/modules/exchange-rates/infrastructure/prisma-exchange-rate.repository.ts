import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type {
  ExchangeRatePage,
  ExchangeRateRecord,
  ExchangeRateRepository,
  NewExchangeRate,
} from '../domain/exchange-rate.js';

const PAIR = { baseCurrency: 'USD', quoteCurrency: 'CLP' } as const;

const SELECT = {
  id: true,
  rate: true,
  source: true,
  observedAt: true,
  fetchedAt: true,
  isValid: true,
  errorMessage: true,
} as const;

type Row = Omit<ExchangeRateRecord, 'rate'> & { rate: Prisma.Decimal | null };

const toRecord = (row: Row): ExchangeRateRecord => ({ ...row, rate: row.rate?.toFixed(4) ?? null });

/** La respuesta de la fuente se guarda como JSON; si no es serializable, como texto. */
const toJson = (raw: unknown): Prisma.InputJsonValue | typeof Prisma.DbNull => {
  if (raw === null || raw === undefined) return Prisma.DbNull;
  try {
    return JSON.parse(JSON.stringify(raw)) as Prisma.InputJsonValue;
  } catch {
    return String(raw);
  }
};

@Injectable()
export class PrismaExchangeRateRepository implements ExchangeRateRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(attempt: NewExchangeRate): Promise<ExchangeRateRecord> {
    const row = await this.prisma.exchangeRate.create({
      data: {
        ...PAIR,
        rate: attempt.rate,
        source: attempt.source.slice(0, 60),
        observedAt: attempt.observedAt,
        fetchedAt: attempt.fetchedAt,
        isValid: attempt.isValid,
        errorMessage: attempt.errorMessage?.slice(0, 500) ?? null,
        rawPayload: toJson(attempt.rawPayload),
      },
      select: SELECT,
    });
    return toRecord(row);
  }

  async findLatestValid(): Promise<ExchangeRateRecord | null> {
    const row = await this.prisma.exchangeRate.findFirst({
      where: { ...PAIR, isValid: true },
      orderBy: { fetchedAt: 'desc' },
      select: SELECT,
    });
    return row ? toRecord(row) : null;
  }

  async findLatestAttempt(): Promise<ExchangeRateRecord | null> {
    const row = await this.prisma.exchangeRate.findFirst({
      where: PAIR,
      orderBy: { fetchedAt: 'desc' },
      select: SELECT,
    });
    return row ? toRecord(row) : null;
  }

  async listSince(since: Date, page: { skip: number; take: number }): Promise<ExchangeRatePage> {
    const where = { ...PAIR, fetchedAt: { gte: since } };
    const [rows, totalItems] = await this.prisma.$transaction([
      this.prisma.exchangeRate.findMany({
        where,
        orderBy: { fetchedAt: 'desc' },
        skip: page.skip,
        take: page.take,
        select: SELECT,
      }),
      this.prisma.exchangeRate.count({ where }),
    ]);
    return { items: rows.map(toRecord), totalItems };
  }
}
