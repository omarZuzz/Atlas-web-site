import { Logger } from '@nestjs/common';
import type { AuditEntry, AuditRepository } from '../domain/audit-entry.js';
import { AuditService } from './audit.service.js';

const entry: AuditEntry = { userId: 'u1', action: 'auth.login', entity: 'user', entityId: 'u1' };

describe('AuditService', () => {
  it('guarda el registro en el repositorio', async () => {
    const saved: AuditEntry[] = [];
    const repository: AuditRepository = {
      save: (value) => Promise.resolve(void saved.push(value)),
    };
    await new AuditService(repository).record(entry);
    expect(saved).toEqual([entry]);
  });

  it('no interrumpe la acción si la base falla', async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const repository: AuditRepository = { save: () => Promise.reject(new Error('sin base')) };
    await expect(new AuditService(repository).record(entry)).resolves.toBeUndefined();
  });
});
