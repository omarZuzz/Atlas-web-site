import { Inject, Injectable, UnprocessableEntityException } from '@nestjs/common';
import type { RoleName } from '@atlas/shared';
import type { ActorContext } from '../../../shared/http/request-context.js';
import { AuditService } from '../../audit/application/audit.service.js';
import { HighlightCardsService } from '../../catalogs/application/highlight-cards.service.js';
import { RolePermissionsService } from '../../roles/application/role-permissions.service.js';
import { SystemSettingsService } from '../../settings/application/system-settings.service.js';
import {
  PACKAGE_REPOSITORY,
  type PackageRecord,
  type PackageRepository,
  type TrashedPackage,
} from '../domain/package.js';
import { PACKAGE_COMMITMENTS, type PackageCommitmentsPort } from '../domain/package-commitments.js';
import { PackageStatus } from '../domain/package-status.js';
import { PACKAGE_LIFECYCLE_MESSAGES as M } from './package-messages.js';
import { findPackageOrFail } from './package-support.js';
import { findForSave } from './package-step-support.js';
import { TransitionPackageStatusUseCase } from './transition-package-status.use-case.js';

/** Clave de `system_settings` con los días en la papelera antes del borrado (D-18). */
export const TRASH_RETENTION_KEY = 'packages.trash_retention_days';
export const TRASH_RETENTION_DEFAULT_DAYS = 30;

/** Días de retención configurados; si falta o no es un entero ≥ 1, 30 (D-18). */
export const trashRetentionDays = (value: unknown): number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1
    ? value
    : TRASH_RETENTION_DEFAULT_DAYS;

interface LifecycleCommand {
  id: string;
  updatedAt: string;
  actor: ActorContext;
  /** Roles de la sesión: los permisos se leen en cada petición (CONTEXTO). */
  roles: readonly RoleName[];
}

/** Cambia el estado con el punto único, tras comprobar la versión leída (RNF-CRU-15). */
@Injectable()
export class PackageStatusChanger {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    private readonly transition: TransitionPackageStatusUseCase,
    private readonly permissions: RolePermissionsService,
  ) {}

  async change(
    command: LifecycleCommand,
    to: PackageStatus,
    reason: string | null,
    check: (before: PackageRecord) => void = () => undefined,
    now: Date = new Date(),
  ): Promise<PackageRecord> {
    const { before } = await findForSave(this.packages, command.id, command.updatedAt);
    check(before);
    await this.transition.execute(
      {
        packageId: command.id,
        to,
        reason,
        actor: {
          type: 'USER',
          userId: command.actor.actorId,
          permissions: await this.permissions.permissionsOf(command.roles),
        },
        ip: command.actor.ip,
        userAgent: command.actor.userAgent,
      },
      now,
    );
    return findPackageOrFail(this.packages, command.id);
  }
}

/** HU-CRU-27 · Despublicar: Publicado → Inactivo con motivo; deja de verse en el sitio. */
@Injectable()
export class UnpublishPackageUseCase {
  constructor(private readonly changer: PackageStatusChanger) {}

  execute(command: LifecycleCommand & { reason: string | undefined }): Promise<PackageRecord> {
    const reason = command.reason?.trim() ?? '';
    if (!reason) throw new UnprocessableEntityException(M.unpublishReasonRequired);
    return this.changer.change(command, PackageStatus.DRAFT, reason);
  }
}

/** HU-CRU-28 · criterio 1: a la papelera escribiendo el título para confirmar. */
@Injectable()
export class TrashPackageUseCase {
  constructor(private readonly changer: PackageStatusChanger) {}

  execute(command: LifecycleCommand & { confirmTitle: string }): Promise<PackageRecord> {
    return this.changer.change(command, PackageStatus.TRASHED, null, (before) => {
      if (command.confirmTitle.trim() !== before.title.trim()) {
        throw new UnprocessableEntityException(M.trashTitleMismatch);
      }
    });
  }
}

/** HU-CRU-28 · criterio 2: restaurar vuelve a Inactivo. */
@Injectable()
export class RestorePackageUseCase {
  constructor(private readonly changer: PackageStatusChanger) {}

  execute(command: LifecycleCommand): Promise<PackageRecord> {
    return this.changer.change(command, PackageStatus.DRAFT, null, (before) => {
      if (before.status !== PackageStatus.TRASHED) {
        throw new UnprocessableEntityException(M.notInTrash);
      }
    });
  }
}

export interface PurgeOutcome {
  purged: TrashedPackage[];
  blocked: TrashedPackage[];
}

/**
 * Borrado definitivo de los paquetes de la papelera (HU-CRU-28 · criterios 3 a 5 y HU-CRU-35).
 * No borra los que tienen reservas o cotizaciones, ni los archivos ni las imágenes de catálogos;
 * sí las tarjetas que eran solo de ese paquete (D-61). Audita cada paquete borrado.
 */
@Injectable()
export class PackageTrashPurger {
  constructor(
    @Inject(PACKAGE_REPOSITORY) private readonly packages: PackageRepository,
    @Inject(PACKAGE_COMMITMENTS) private readonly commitments: PackageCommitmentsPort,
    private readonly cards: HighlightCardsService,
    private readonly audit: AuditService,
  ) {}

  async purge(cutoff: Date | null, actor: ActorContext | null): Promise<PurgeOutcome> {
    const outcome: PurgeOutcome = { purged: [], blocked: [] };
    for (const trashed of await this.packages.findTrashed(cutoff)) {
      if (await this.commitments.hasCommitments(trashed.id)) {
        outcome.blocked.push(trashed);
        continue;
      }
      if (!(await this.packages.deleteTrashed(trashed.id))) continue;
      await this.cards.deleteUnused(trashed.highlightCardIds);
      outcome.purged.push(trashed);
      await this.audit.record({
        userId: actor?.actorId ?? null,
        action: 'package.purge',
        entity: 'packages',
        entityId: trashed.id,
        before: { title: trashed.title, slug: trashed.slug, trashedAt: trashed.trashedAt },
        after: null,
        ip: actor?.ip ?? null,
        userAgent: actor?.userAgent ?? null,
      });
    }
    return outcome;
  }
}

const summary = (outcome: PurgeOutcome) => ({
  purged: outcome.purged.length,
  blocked: outcome.blocked.length,
});

/** HU-CRU-28 · criterio 3: vaciar la papelera antes de tiempo (`packages.purge`). */
@Injectable()
export class EmptyPackageTrashUseCase {
  constructor(
    private readonly purger: PackageTrashPurger,
    private readonly audit: AuditService,
  ) {}

  async execute(actor: ActorContext): Promise<{ purged: number; blocked: number }> {
    const outcome = await this.purger.purge(null, actor);
    await this.audit.record({
      userId: actor.actorId,
      action: 'package.trash.empty',
      entity: 'packages',
      entityId: null,
      before: null,
      after: {
        purged: outcome.purged.length,
        titles: outcome.purged.map((item) => item.title),
        blocked: outcome.blocked.map((item) => item.title),
      },
      ip: actor.ip,
      userAgent: actor.userAgent,
    });
    return summary(outcome);
  }
}

/** HU-CRU-35 · Tarea diaria `purge-trash`: idempotente; registra cuántos y cuáles borró. */
@Injectable()
export class PurgePackageTrashUseCase {
  constructor(
    private readonly purger: PackageTrashPurger,
    private readonly settings: SystemSettingsService,
    private readonly audit: AuditService,
  ) {}

  async execute(now: Date = new Date()): Promise<{ purged: number; blocked: number }> {
    const stored = (await this.settings.getMany([TRASH_RETENTION_KEY])).get(TRASH_RETENTION_KEY);
    const days = trashRetentionDays(stored?.value);
    const cutoff = new Date(now.getTime() - days * 86_400_000);
    const outcome = await this.purger.purge(cutoff, null);
    await this.audit.record({
      userId: null,
      action: 'cron.purge-trash',
      entity: 'packages',
      entityId: null,
      before: null,
      after: {
        retentionDays: days,
        purged: outcome.purged.length,
        titles: outcome.purged.map((item) => item.title),
        blocked: outcome.blocked.map((item) => item.title),
      },
      ip: null,
      userAgent: null,
    });
    return summary(outcome);
  }
}
