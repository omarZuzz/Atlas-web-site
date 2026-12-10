import { Logger } from '@nestjs/common';
import type { AuditEntry, AuditRepository } from '../domain/audit-entry.js';
import { AuditService } from './audit.service.js';

/** El servicio solo escribe: la lectura no se usa en estas pruebas. */
const noHistory: Pick<AuditRepository, 'findByEntity'> = {
  findByEntity: () => Promise.resolve({ items: [], totalItems: 0 }),
};

const entry: AuditEntry = { userId: 'u1', action: 'auth.login', entity: 'user', entityId: 'u1' };

describe('AuditService', () => {
  it('guarda el registro en el repositorio', async () => {
    const saved: AuditEntry[] = [];
    const repository: AuditRepository = {
      ...noHistory,
      save: (value) => Promise.resolve(void saved.push(value)),
    };
    await new AuditService(repository).record(entry);
    expect(saved).toEqual([entry]);
  });

  it('guarda listas y objetos anidados, con los datos sensibles ocultos', async () => {
    const saved: AuditEntry[] = [];
    const repository: AuditRepository = {
      ...noHistory,
      save: (value) => Promise.resolve(void saved.push(value)),
    };
    await new AuditService(repository).record({
      ...entry,
      action: 'package.fares.update',
      before: { fares: [{ cabin: 'Interior', total: '799.00' }] },
      after: { fares: [{ cabin: 'Interior', total: '849.00' }], apiToken: 'x' },
    });
    expect(saved[0]?.before).toEqual({ fares: [{ cabin: 'Interior', total: '799.00' }] });
    expect(saved[0]?.after).toEqual({
      fares: [{ cabin: 'Interior', total: '849.00' }],
      apiToken: '[oculto]',
    });
  });

  it('no interrumpe la acción si la base falla', async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const repository: AuditRepository = {
      ...noHistory,
      save: () => Promise.reject(new Error('sin base')),
    };
    await expect(new AuditService(repository).record(entry)).resolves.toBeUndefined();
  });
});
