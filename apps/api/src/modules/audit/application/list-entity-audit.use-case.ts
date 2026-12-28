import { Inject, Injectable } from '@nestjs/common';
import { buildPaginationMeta, type PaginatedResponse } from '@atlas/shared';
import { type AuditChange, diffAuditData } from '../domain/audit-diff.js';
import { AUDIT_REPOSITORY, type AuditRecord, type AuditRepository } from '../domain/audit-entry.js';

export interface ListEntityAuditQuery {
  entity: string;
  entityId: string;
  page: number;
  pageSize: number;
}

export type AuditHistoryItem = AuditRecord & { changes: AuditChange[] };

/**
 * HU-CRU-52 (base) y HU-SEG-03: historial de una entidad (p. ej. `package` + id), paginado y del
 * más reciente al más antiguo, con los campos que cambiaron en cada registro. Lo usará la
 * pestaña Historial del paquete (módulo 07). `userId` null = acción del Sistema.
 */
@Injectable()
export class ListEntityAuditUseCase {
  constructor(@Inject(AUDIT_REPOSITORY) private readonly repository: AuditRepository) {}

  async execute(query: ListEntityAuditQuery): Promise<PaginatedResponse<AuditHistoryItem>> {
    const { items, totalItems } = await this.repository.findByEntity(query.entity, query.entityId, {
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    });
    return {
      data: items.map((item) => ({ ...item, changes: diffAuditData(item.before, item.after) })),
      meta: buildPaginationMeta(query.page, query.pageSize, totalItems),
    };
  }
}
