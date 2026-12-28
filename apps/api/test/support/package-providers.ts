import type { Provider } from '@nestjs/common';
import { AuditService } from '../../src/modules/audit/application/audit.service.js';
import { ListEntityAuditUseCase } from '../../src/modules/audit/application/list-entity-audit.use-case.js';
import {
  AUDIT_REPOSITORY,
  type AuditPage,
  type AuditRepository,
} from '../../src/modules/audit/domain/audit-entry.js';
import { GetPackageHistoryUseCase } from '../../src/modules/packages/application/get-package-history.use-case.js';
import {
  EmptyPackageTrashUseCase,
  PackageStatusChanger,
  PackageTrashPurger,
  RestorePackageUseCase,
  TrashPackageUseCase,
  UnpublishPackageUseCase,
} from '../../src/modules/packages/application/package-lifecycle.use-cases.js';
import {
  GetPackagePublishCheckUseCase,
  PublishPackageUseCase,
  PublishedPackageRefresher,
  SavePackageScheduleUseCase,
} from '../../src/modules/packages/application/package-publish.use-cases.js';
import { TransitionPackageStatusUseCase } from '../../src/modules/packages/application/transition-package-status.use-case.js';
import { PACKAGE_COMMITMENTS } from '../../src/modules/packages/domain/package-commitments.js';
import { PACKAGE_STATUS_REPOSITORY } from '../../src/modules/packages/domain/package-status.repository.js';
import { SystemSettingsService } from '../../src/modules/settings/application/system-settings.service.js';
import type { FakeAudit } from '../fakes/auth-fakes.js';
import { InMemorySystemSettings } from '../fakes/exchange-rate-fakes.js';
import type { InMemoryPackages } from '../fakes/package-fakes.js';

/** Compromisos (reservas o cotizaciones) ajustables desde la prueba; hoy en producción, ninguno. */
export class FakePackageCommitments {
  readonly withCommitments = new Set<string>();
  hasCommitments(packageId: string): Promise<boolean> {
    return Promise.resolve(this.withCommitments.has(packageId));
  }
}

/** Lee como bitácora lo que registró la auditoría falsa (el más reciente primero). */
class FakeAuditHistory implements AuditRepository {
  constructor(private readonly audit: FakeAudit) {}
  save(): Promise<void> {
    return Promise.resolve();
  }
  findByEntity(
    entity: string,
    entityId: string,
    page: { skip: number; take: number },
  ): Promise<AuditPage> {
    const items = this.audit.entries
      .map((entry, index) => ({ entry, index }))
      .filter(({ entry }) => entry.entity === entity && entry.entityId === entityId)
      .reverse()
      .map(({ entry, index }) => ({
        id: `audit-${index + 1}`,
        userId: entry.userId,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId ?? null,
        before: entry.before ?? null,
        after: entry.after ?? null,
        ip: entry.ip ?? null,
        userAgent: entry.userAgent ?? null,
        createdAt: new Date(Date.UTC(2026, 11, 10) + index * 1000),
      }));
    return Promise.resolve({
      items: items.slice(page.skip, page.skip + page.take),
      totalItems: items.length,
    });
  }
}

/**
 * Proveedores de publicación, estados, papelera e historial que necesita
 * `AdminPackagesController` (módulo 07). El repositorio falso de paquetes también guarda los
 * cambios de estado.
 */
export const packageStatusProviders = (
  packages: InMemoryPackages,
  commitments: FakePackageCommitments = new FakePackageCommitments(),
  settings: InMemorySystemSettings = new InMemorySystemSettings(),
): Provider[] => [
  { provide: SystemSettingsService, useValue: settings },
  PublishedPackageRefresher,
  SavePackageScheduleUseCase,
  GetPackagePublishCheckUseCase,
  PublishPackageUseCase,
  TransitionPackageStatusUseCase,
  { provide: PACKAGE_STATUS_REPOSITORY, useValue: packages },
  PackageStatusChanger,
  UnpublishPackageUseCase,
  TrashPackageUseCase,
  RestorePackageUseCase,
  PackageTrashPurger,
  EmptyPackageTrashUseCase,
  { provide: PACKAGE_COMMITMENTS, useValue: commitments },
  GetPackageHistoryUseCase,
  ListEntityAuditUseCase,
  {
    provide: AUDIT_REPOSITORY,
    useFactory: (audit: AuditService) => new FakeAuditHistory(audit as unknown as FakeAudit),
    inject: [AuditService],
  },
];
