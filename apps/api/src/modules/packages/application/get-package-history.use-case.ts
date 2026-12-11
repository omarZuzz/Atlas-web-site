import { Inject, Injectable } from '@nestjs/common';
import type { PackageHistoryItem, PaginatedResponse } from '@atlas/shared';
import { ListEntityAuditUseCase } from '../../audit/application/list-entity-audit.use-case.js';
import { UserAccountsService } from '../../users/application/user-accounts.service.js';
import { PACKAGE_REPOSITORY, type PackageRepository } from '../domain/package.js';
import { findPackageOrFail } from './package-support.js';

/** Entidad con la que se audita todo lo del paquete (D-66). */
export const PACKAGE_AUDIT_ENTITY = 'packages';

/**
 * HU-CRU-52 · Historial del paquete, del más reciente al más antiguo: quién (o "Sistema"), qué
 * acción, el motivo y los campos que cambiaron. Lee solo la auditoría: cada cambio de estado
 * también se audita con su motivo y su origen, así no aparece dos veces (D-70).
 */
@Injectable()
export class GetPackageHistoryUseCase {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    private readonly audit: ListEntityAuditUseCase,
    private readonly users: UserAccountsService,
  ) {}

  async execute(
    id: string,
    page: number,
    pageSize: number,
  ): Promise<PaginatedResponse<PackageHistoryItem>> {
    await findPackageOrFail(this.packages, id);
    const history = await this.audit.execute({
      entity: PACKAGE_AUDIT_ENTITY,
      entityId: id,
      page,
      pageSize,
    });
    const userIds = [
      ...new Set(history.data.flatMap((item) => (item.userId ? [item.userId] : []))),
    ];
    const names = await this.users.namesByIds(userIds);
    return {
      meta: history.meta,
      data: history.data.map((item) => {
        const reason = item.after?.reason;
        return {
          id: item.id,
          at: item.createdAt.toISOString(),
          actorName: item.userId ? (names.get(item.userId) ?? null) : null,
          action: item.action,
          reason: typeof reason === 'string' ? reason : null,
          changes: item.changes,
        };
      }),
    };
  }
}
