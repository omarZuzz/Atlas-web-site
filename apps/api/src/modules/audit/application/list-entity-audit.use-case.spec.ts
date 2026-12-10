import type { AuditRecord, AuditRepository } from '../domain/audit-entry.js';
import { ListEntityAuditUseCase } from './list-entity-audit.use-case.js';

const record = (
  id: string,
  minutes: number,
  overrides: Partial<AuditRecord> = {},
): AuditRecord => ({
  id,
  userId: 'admin-1',
  action: 'package.fares.update',
  entity: 'package',
  entityId: 'pkg-1',
  before: null,
  after: null,
  ip: null,
  userAgent: null,
  createdAt: new Date(Date.UTC(2027, 0, 10, 12, minutes)),
  ...overrides,
});

/** Bitácora en memoria que respeta el contrato: filtra por entidad y ordena del más reciente. */
const repositoryWith = (records: AuditRecord[]): AuditRepository => ({
  save: () => Promise.resolve(),
  findByEntity: (entity, entityId, { skip, take }) => {
    const matching = records
      .filter((item) => item.entity === entity && item.entityId === entityId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return Promise.resolve({
      items: matching.slice(skip, skip + take),
      totalItems: matching.length,
    });
  },
});

describe('ListEntityAuditUseCase (HU-CRU-52 base)', () => {
  const records = [
    record('a1', 1, {
      before: { fares: [{ id: 'f1', programPriceUsd: '457.00' }] },
      after: { fares: [{ id: 'f1', programPriceUsd: '499.00' }] },
    }),
    record('a2', 5, {
      userId: null,
      action: 'package.status.update',
      before: { status: 'PUBLISHED' },
      after: { status: 'EXPIRED', reason: 'Fecha límite cumplida' },
    }),
    record('a3', 3),
    record('otro', 9, { entityId: 'pkg-2' }),
  ];

  it('pagina el historial de la entidad del más reciente al más antiguo, con sus cambios', async () => {
    const result = await new ListEntityAuditUseCase(repositoryWith(records)).execute({
      entity: 'package',
      entityId: 'pkg-1',
      page: 1,
      pageSize: 2,
    });

    expect(result.meta).toEqual({ page: 1, pageSize: 2, totalItems: 3, totalPages: 2 });
    expect(result.data.map((item) => item.id)).toEqual(['a2', 'a3']);
    expect(result.data[0]?.userId).toBeNull(); // Sistema
    expect(result.data[0]?.changes).toEqual([
      { path: 'reason', before: null, after: 'Fecha límite cumplida' },
      { path: 'status', before: 'PUBLISHED', after: 'EXPIRED' },
    ]);
  });

  it('la segunda página trae el resto con el detalle de campos', async () => {
    const result = await new ListEntityAuditUseCase(repositoryWith(records)).execute({
      entity: 'package',
      entityId: 'pkg-1',
      page: 2,
      pageSize: 2,
    });
    expect(result.data.map((item) => item.id)).toEqual(['a1']);
    expect(result.data[0]?.changes).toEqual([
      { path: 'fares[id=f1].programPriceUsd', before: '457.00', after: '499.00' },
    ]);
  });
});
