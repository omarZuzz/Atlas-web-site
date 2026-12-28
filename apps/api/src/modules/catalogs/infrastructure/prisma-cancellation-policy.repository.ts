import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import type {
  CancellationPolicyData,
  CancellationPolicyRecord,
  CancellationPolicyRepository,
} from '../domain/cancellation-policy.js';

const include = { tiers: { orderBy: { sortOrder: 'asc' } } } as const;
type Row = Prisma.CancellationPolicyGetPayload<{ include: typeof include }>;

const toRecord = (row: Row): CancellationPolicyRecord => ({
  id: row.id,
  cruiseLineId: row.cruiseLineId,
  name: row.name,
  minNights: row.minNights,
  maxNights: row.maxNights,
  isActive: row.isActive,
  tiers: row.tiers.map((tier) => ({
    daysBeforeMin: tier.daysBeforeMin,
    daysBeforeMax: tier.daysBeforeMax,
    penaltyType: tier.penaltyType,
    penaltyValue: tier.penaltyValue.toFixed(2),
  })),
  updatedAt: row.updatedAt,
});

const tierRows = (data: CancellationPolicyData) =>
  data.tiers.map((tier, sortOrder) => ({ ...tier, sortOrder }));

@Injectable()
export class PrismaCancellationPolicyRepository implements CancellationPolicyRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listByCruiseLine(cruiseLineId: string): Promise<CancellationPolicyRecord[]> {
    const rows = await this.prisma.cancellationPolicy.findMany({
      where: { cruiseLineId },
      include,
      orderBy: [{ minNights: 'asc' }, { name: 'asc' }],
    });
    return rows.map(toRecord);
  }

  async findById(id: string): Promise<CancellationPolicyRecord | null> {
    const row = await this.prisma.cancellationPolicy.findUnique({ where: { id }, include });
    return row ? toRecord(row) : null;
  }

  /** El `create` anidado de Prisma guarda la política y sus tramos en una sola sentencia. */
  async create(
    cruiseLineId: string,
    input: CancellationPolicyData,
  ): Promise<CancellationPolicyRecord> {
    const { name, minNights, maxNights, isActive } = input;
    const row = await this.prisma.cancellationPolicy.create({
      data: {
        name,
        minNights,
        maxNights,
        isActive,
        cruiseLineId,
        tiers: { create: tierRows(input) },
      },
      include,
    });
    return toRecord(row);
  }

  async update(id: string, input: CancellationPolicyData): Promise<CancellationPolicyRecord> {
    const { name, minNights, maxNights, isActive } = input;
    // RNF-CRU-14: borrar y volver a crear los tramos va en la misma transacción.
    const row = await this.prisma.$transaction(async (tx) => {
      await tx.cancellationPolicyTier.deleteMany({ where: { policyId: id } });
      return tx.cancellationPolicy.update({
        where: { id },
        data: { name, minNights, maxNights, isActive, tiers: { create: tierRows(input) } },
        include,
      });
    });
    return toRecord(row);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.cancellationPolicy.delete({ where: { id } });
  }
}
